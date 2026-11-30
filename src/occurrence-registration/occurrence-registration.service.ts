import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {CategoriesService} from '../categories/categories.service.js';
import {RegionsService} from '../regions/regions.service.js';
import {
  CreateOccurrenceDto,
  PreparedOccurrence,
} from './dto/create-occurrence.dto.js';
import {PreflightOccurrenceRegistrationDto} from './dto/preflight-occurrence-registration.dto.js';

/**
 * Service responsible for preflight validation and normalization of occurrence
 * registration payloads before persistence.
 *
 * **Structural invariant:**
 * - `this.regions` references a valid {@link RegionsService} instance.
 * - `this.categories` references a valid {@link CategoriesService} instance.
 * - Never writes to the database; only validates and resolves trusted
 *   references (`regionId`, `categoryId`).
 */
@Injectable()
export class OccurrenceRegistrationService {
  /**
   * Initializes the occurrence registration service.
   *
   * @param regions {@link RegionsService} instance.
   * @param categories {@link CategoriesService} instance.
   *
   * **Input assertion (precondition):**
   * - `regions != null` and `categories != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.regions === regions` and `this.categories === categories`.
   */
  constructor(
    private readonly regions: RegionsService,
    private readonly categories: CategoriesService,
  ) {}

  /**
   * Verifies that the selected category exists and is active, and that the
   * provided coordinates fall within an active supported region.
   *
   * @param dto Preflight coordinates and category identifier.
   * @returns Promise resolving to `{allowed: true, region, category, location}`.
   * @throws {NotFoundException} When the category does not exist.
   * @throws {BadRequestException} When the category is inactive.
   * @throws {BadGatewayException} When the external map provider fails.
   * @throws {UnprocessableEntityException} When the coordinates are not in an
   * active supported region.
   *
   * **Input assertion (precondition):**
   * - `dto != null` with `latitude` in `[-90, 90]`, `longitude` in
   *   `[-180, 180]`, and positive integer `categoryId`.
   *
   * **Output assertion (postcondition):**
   * - If `category` is missing or inactive, throws `NotFoundException` or
   *   `BadRequestException`.
   * - If `regions.verifyCoordinates` returns `allowed: false`, throws
   *   `BadGatewayException` (for `'EXTERNAL_FAILURE'`) or
   *   `UnprocessableEntityException` (for any other reason).
   * - Otherwise returns `{allowed: true, region, category, location}` with
   *   `category.isActive === true` and `region.isActive === true`.
   */
  async preflight(dto: PreflightOccurrenceRegistrationDto) {
    const category = await this.categories.findActiveById(dto.categoryId);
    if (!category) throw new NotFoundException('Categoria não encontrada.');
    if (!category.isActive) {
      throw new BadRequestException('A categoria selecionada não está ativa.');
    }

    const verification = await this.regions.verifyCoordinates({
      latitude: dto.latitude,
      longitude: dto.longitude,
    });
    if (!verification.allowed) {
      if (verification.reason === 'EXTERNAL_FAILURE') {
        throw new BadGatewayException(verification);
      }
      throw new UnprocessableEntityException(verification);
    }

    return {
      allowed: true as const,
      region: verification.region,
      category,
      location: verification.location,
    };
  }

  /**
   * Validates registration eligibility and extracts trusted region and
   * category identifiers.
   *
   * @param dto Preflight coordinates and category identifier.
   * @returns Promise resolving to `{latitude, longitude, regionId, categoryId}`.
   *
   * **Input assertion (precondition):**
   * - Same preconditions as {@link preflight}.
   *
   * **Output assertion (postcondition):**
   * - Returns trusted `{latitude, longitude, regionId, categoryId}` where both
   *   `regionId` and `categoryId` correspond to active records.
   */
  async validateForRegistration(dto: PreflightOccurrenceRegistrationDto) {
    const result = await this.preflight(dto);
    return {
      latitude: dto.latitude,
      longitude: dto.longitude,
      regionId: result.region.id,
      categoryId: result.category.id,
    };
  }

  /**
   * Validates and normalizes a {@link CreateOccurrenceDto} into a
   * {@link PreparedOccurrence} ready for transactional persistence.
   *
   * @param dto Occurrence creation payload.
   * @returns Promise resolving to {@link PreparedOccurrence}.
   *
   * **Input assertion (precondition):**
   * - `dto != null` with valid `title`, `description`, `latitude`,
   *   `longitude`, `categoryId`, and optional `image`.
   *
   * **Output assertion (postcondition):**
   * - `title` and `description` are trimmed, `regionId` and `categoryId` are
   *   verified active, and `image` is preserved iff provided.
   */
  async prepareOccurrence(
    dto: CreateOccurrenceDto,
  ): Promise<PreparedOccurrence> {
    const trusted = await this.validateForRegistration(dto);

    return {
      title: dto.title.trim(),
      description: dto.description.trim(),
      ...trusted,
      ...(dto.image === undefined ? {} : {image: dto.image}),
    };
  }
}
