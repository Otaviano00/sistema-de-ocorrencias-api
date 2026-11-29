import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {CategoriesService} from '../categories/categories.service.js';
import {RegionsService} from '../regions/regions.service.js';
import {PreflightOccurrenceRegistrationDto} from './dto/preflight-occurrence-registration.dto.js';

@Injectable()
export class OccurrenceRegistrationService {
  constructor(
    private readonly regions: RegionsService,
    private readonly categories: CategoriesService,
  ) {}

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
      throw new UnprocessableEntityException(verification);
    }

    return {
      allowed: true as const,
      region: verification.region,
      category,
      location: verification.location,
    };
  }

  async validateForRegistration(dto: PreflightOccurrenceRegistrationDto) {
    const result = await this.preflight(dto);
    return {
      latitude: dto.latitude,
      longitude: dto.longitude,
      regionId: result.region.id,
      categoryId: result.category.id,
    };
  }
}
