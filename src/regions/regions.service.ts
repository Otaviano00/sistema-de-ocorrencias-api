import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {Coordinates} from '../maps/maps.contract.js';
import {MapasService} from '../maps/maps.service.js';
import {PrismaService} from '../prisma/prisma.service.js';
import {ActivateRegionDto} from './dto/region.dto.js';

type RegionSummary = {
  id: number;
  providerId: string | null;
  name: string;
  municipality: string | null;
  state: string | null;
  isActive: boolean;
};

type RegionLocation = {
  neighborhood: string | null;
  municipality: string | null;
  state: string | null;
  displayAddress: string | null;
};

/**
 * Result of verifying whether geographic coordinates fall within a registered
 * and active region.
 */
export type RegionVerificationResult =
  | {allowed: true; region: RegionSummary; location: RegionLocation}
  | {
      allowed: false;
      reason:
        | 'EXTERNAL_FAILURE'
        | 'LOCATION_NOT_FOUND'
        | 'INCONCLUSIVE_NEIGHBORHOOD'
        | 'REGION_NOT_ATTENDED';
      message: string;
      location?: RegionLocation;
    };

/**
 * Normalizes a text string for accent-, case-, and edge-whitespace-insensitive
 * comparison.
 *
 * @param value Input text to normalize.
 * @returns Trimmed lowercase string stripped of Unicode diacritical marks.
 *
 * **Input assertion (precondition):**
 * - `value` is a defined `string` (`value !== null && value !== undefined`).
 *
 * **Output assertion (postcondition):**
 * - Returns a lowercase `string` with no leading/trailing whitespace and no
 *   Unicode combining diacritics.
 */
function normalize(value: string) {
  return value
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Service responsible for managing supported geographic regions and verifying
 * coordinates via reverse geocoding.
 *
 * **Structural invariant:**
 * - `this.prisma` references a valid {@link PrismaService} instance connected
 *   to the `regions` table.
 * - `this.maps` references a valid {@link MapasService} instance.
 * - Every persisted region in `regions` has `id > 0`, a non-empty `name`, and
 *   a boolean `isActive`; when created via `activate`, `providerId`,
 *   `municipality`, and `state` are also non-empty strings.
 */
@Injectable()
export class RegionsService {
  /**
   * Initializes the regions service with its persistence and geocoding
   * dependencies.
   *
   * @param prisma Prisma client for database access.
   * @param maps Map provider integration service.
   *
   * **Input assertion (precondition):**
   * - `prisma != null` and `maps != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.prisma === prisma` and `this.maps === maps`.
   */
  constructor(
    private readonly prisma: PrismaService,
    private readonly maps: MapasService,
  ) {}

  /**
   * Lists all regions registered in the system.
   *
   * @returns Promise resolving to all regions ordered alphabetically by `name`.
   *
   * **Input assertion (precondition):**
   * - No specific precondition beyond the service structural invariants.
   *
   * **Output assertion (postcondition):**
   * - Returns all records from `regions` sorted in ascending order by `name`
   *   (`r[i].name <= r[i+1].name`).
   * - The state of the `regions` table is unchanged.
   */
  findAll() {
    return this.prisma.region.findMany({orderBy: {name: 'asc'}});
  }

  /**
   * Searches candidate regions in the external map provider.
   *
   * @param query Textual search query.
   * @returns Promise resolving to candidate regions returned by the provider.
   * @throws {BadRequestException} When `query.trim().length < 3`.
   *
   * **Input assertion (precondition):**
   * - `query` is a `string` such that `query.trim().length >= 3`.
   *
   * **Output assertion (postcondition):**
   * - If `query.trim().length >= 3`, delegates to
   *   `maps.searchRegions(query.trim())` and returns its result.
   * - If `query.trim().length < 3`, throws `BadRequestException` without
   *   querying the external provider.
   */
  search(query: string) {
    const normalized = query.trim();
    if (normalized.length < 3) {
      throw new BadRequestException(
        'A busca precisa ter ao menos 3 caracteres.',
      );
    }
    return this.maps.searchRegions(normalized);
  }

  /**
   * Activates a geographic region in the database (creating it if no record
   * exists for the given `providerId`).
   *
   * @param dto Region data obtained from the map provider.
   * @returns Promise resolving to the persisted active region.
   * @throws {BadRequestException} When any required field is empty after
   * trimming.
   *
   * **Input assertion (precondition):**
   * - `dto != null` and `dto.providerId`, `dto.name`, `dto.municipality`, and
   *   `dto.state` are all non-empty after `trim()`.
   *
   * **Output assertion (postcondition):**
   * - If any of the 4 trimmed fields is empty, throws `BadRequestException`
   *   without modifying the database.
   * - Otherwise performs an `upsert` by `providerId`: if it already exists,
   *   sets `isActive = true`; if not, creates the record with the trimmed
   *   values and `isActive = true`. Returns the resulting record with
   *   `isActive === true`.
   */
  activate(dto: ActivateRegionDto) {
    const providerId = dto.providerId.trim();
    const name = dto.name.trim();
    const municipality = dto.municipality.trim();
    const state = dto.state.trim();
    if (!providerId || !name || !municipality || !state) {
      throw new BadRequestException('Região geográfica inválida.');
    }
    return this.prisma.region.upsert({
      where: {providerId},
      create: {providerId, name, municipality, state, isActive: true},
      update: {isActive: true},
    });
  }

  /**
   * Reactivates an existing region by its identifier.
   *
   * @param id Numeric identifier of the region.
   * @returns Promise resolving to the updated region (`isActive === true`).
   * @throws {NotFoundException} When no region exists with the given `id`.
   *
   * **Input assertion (precondition):**
   * - `id` is a positive integer (`Number.isInteger(id) && id > 0`).
   *
   * **Output assertion (postcondition):**
   * - If a region with `id` exists, updates `isActive` to `true` and returns
   *   the record; otherwise throws `NotFoundException` without modifying the
   *   database.
   */
  async activateExisting(id: number) {
    return this.updateStatus(id, true);
  }

  /**
   * Deactivates an existing region by its identifier.
   *
   * @param id Numeric identifier of the region.
   * @returns Promise resolving to the updated region (`isActive === false`).
   * @throws {NotFoundException} When no region exists with the given `id`.
   *
   * **Input assertion (precondition):**
   * - `id` is a positive integer (`Number.isInteger(id) && id > 0`).
   *
   * **Output assertion (postcondition):**
   * - If a region with `id` exists, updates `isActive` to `false` and returns
   *   the record; otherwise throws `NotFoundException` without modifying the
   *   database.
   */
  deactivate(id: number) {
    return this.updateStatus(id, false);
  }

  /**
   * Verifies whether a geographic coordinate pair belongs to a registered and
   * active region in the system.
   *
   * @param coordinates Geographic coordinates (`latitude` and `longitude`).
   * @returns Promise resolving to {@link RegionVerificationResult} indicating
   * whether the location is supported (`allowed: true`) or the explicit
   * rejection reason (`allowed: false`).
   * @throws {BadRequestException} When the map provider reports
   * `INVALID_COORDINATES`.
   *
   * **Input assertion (precondition):**
   * - `coordinates != null` containing numeric `latitude` and `longitude`.
   *
   * **Output assertion (postcondition):**
   * - The state of the `regions` table is unchanged.
   * - If `maps.reverseGeocode` throws or returns a failure other than
   *   `INVALID_COORDINATES` or `LOCATION_NOT_FOUND`, returns
   *   `{allowed: false, reason: 'EXTERNAL_FAILURE', ...}`.
   * - If `lookup.code === 'INVALID_COORDINATES'`, throws `BadRequestException`.
   * - If `lookup.code === 'LOCATION_NOT_FOUND'`, returns
   *   `{allowed: false, reason: 'LOCATION_NOT_FOUND', ...}`.
   * - If `regionName` cannot be determined or required municipality/state
   *   context is missing, returns
   *   `{allowed: false, reason: 'INCONCLUSIVE_NEIGHBORHOOD', ...}`.
   * - If a matching region with `isActive === true` exists, returns
   *   `{allowed: true, region, location}`; otherwise returns
   *   `{allowed: false, reason: 'REGION_NOT_ATTENDED', ...}`.
   */
  async verifyCoordinates(
    coordinates: Coordinates,
  ): Promise<RegionVerificationResult> {
    let lookup;
    try {
      lookup = await this.maps.reverseGeocode(coordinates);
    } catch {
      return this.failure(
        'EXTERNAL_FAILURE',
        'A consulta ao serviço de mapas falhou.',
      );
    }

    if (!lookup.success) {
      if (lookup.code === 'INVALID_COORDINATES') {
        throw new BadRequestException('Coordenadas inválidas.');
      }
      if (lookup.code === 'LOCATION_NOT_FOUND') {
        return this.failure(
          'LOCATION_NOT_FOUND',
          'Não foi possível identificar o endereço destas coordenadas.',
        );
      }
      return this.failure(
        'EXTERNAL_FAILURE',
        'A consulta ao serviço de mapas falhou.',
      );
    }

    const providerNeighborhood =
      lookup.location.neighborhood?.name.trim() || null;
    const regionName = providerNeighborhood || lookup.location.municipality;
    const location: RegionLocation = {
      neighborhood: regionName,
      municipality: lookup.location.municipality,
      state: lookup.location.state,
      displayAddress: lookup.location.displayAddress,
    };
    if (!regionName) {
      return this.failure(
        'INCONCLUSIVE_NEIGHBORHOOD',
        'Não foi possível identificar o bairro com segurança.',
        location,
      );
    }

    const regions = await this.prisma.region.findMany();
    const candidates = regions.filter(
      region => normalize(region.name) === normalize(regionName),
    );
    const activeRegion = candidates.find(region =>
      this.hasMatchingContext(region, lookup.location),
    );
    if (activeRegion?.isActive) {
      return {allowed: true, region: activeRegion, location};
    }
    if (
      candidates.some(region =>
        this.hasMissingRequiredContext(region, lookup.location),
      )
    ) {
      return this.failure(
        'INCONCLUSIVE_NEIGHBORHOOD',
        'Não foi possível confirmar o contexto geográfico do bairro.',
        location,
      );
    }
    return this.failure(
      'REGION_NOT_ATTENDED',
      'O bairro não está atendido ou a região está inativa.',
      location,
    );
  }

  private hasMatchingContext(
    region: RegionSummary,
    location: {municipality: string | null; state: string | null},
  ) {
    const municipalityMatches =
      region.municipality === null ||
      (location.municipality !== null &&
        normalize(region.municipality) === normalize(location.municipality));
    const stateMatches =
      region.state === null ||
      (location.state !== null &&
        normalize(region.state) === normalize(location.state));
    return municipalityMatches && stateMatches;
  }

  private hasMissingRequiredContext(
    region: RegionSummary,
    location: {municipality: string | null; state: string | null},
  ) {
    return (
      (region.municipality !== null && location.municipality === null) ||
      (region.state !== null && location.state === null)
    );
  }

  private failure(
    reason: Exclude<RegionVerificationResult, {allowed: true}>['reason'],
    message: string,
    location?: RegionLocation,
  ): RegionVerificationResult {
    return {allowed: false, reason, message, ...(location ? {location} : {})};
  }

  private async updateStatus(id: number, isActive: boolean) {
    try {
      return await this.prisma.region.update({where: {id}, data: {isActive}});
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Região não encontrada.');
      }
      throw error;
    }
  }
}
