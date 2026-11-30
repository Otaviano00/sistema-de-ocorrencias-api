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

function normalize(value: string) {
  return value
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

@Injectable()
export class RegionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly maps: MapasService,
  ) {}

  findAll() {
    return this.prisma.region.findMany({orderBy: {name: 'asc'}});
  }

  search(query: string) {
    const normalized = query.trim();
    if (normalized.length < 3) {
      throw new BadRequestException(
        'A busca precisa ter ao menos 3 caracteres.',
      );
    }
    return this.maps.searchRegions(normalized);
  }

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

  async activateExisting(id: number) {
    return this.updateStatus(id, true);
  }

  deactivate(id: number) {
    return this.updateStatus(id, false);
  }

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
