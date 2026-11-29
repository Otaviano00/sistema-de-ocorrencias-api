import {
  BadRequestException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {CategoriesService} from '../categories/categories.service.js';
import {RegionsService} from '../regions/regions.service.js';
import {OccurrenceRegistrationService} from './occurrence-registration.service.js';

const dto = {latitude: -15.763, longitude: -47.878, categoryId: 2};
const category = {id: 2, name: 'Buraco na via', isActive: true};
const verification = {
  allowed: true as const,
  region: {
    id: 1,
    providerId: '123',
    name: 'Asa Norte',
    municipality: 'Brasília',
    state: 'Distrito Federal',
    isActive: true,
  },
  location: {
    neighborhood: 'Asa Norte',
    municipality: 'Brasília',
    state: 'Distrito Federal',
    displayAddress: 'Asa Norte, Brasília, Distrito Federal, Brasil',
  },
};

describe('OccurrenceRegistrationService', () => {
  const regions = {verifyCoordinates: vi.fn()};
  const categories = {findActiveById: vi.fn()};
  let service: OccurrenceRegistrationService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new OccurrenceRegistrationService(
      regions as unknown as RegionsService,
      categories as unknown as CategoriesService,
    );
    regions.verifyCoordinates.mockResolvedValue(verification);
    categories.findActiveById.mockResolvedValue(category);
  });

  it('returns the attended region and active category for preflight', async () => {
    await expect(service.preflight(dto)).resolves.toEqual({
      allowed: true,
      region: verification.region,
      category,
      location: verification.location,
    });
    expect(regions.verifyCoordinates).toHaveBeenCalledWith({
      latitude: dto.latitude,
      longitude: dto.longitude,
    });
    expect(categories.findActiveById).toHaveBeenCalledWith(2);
  });

  it('revalidates and returns trusted IDs for final registration', async () => {
    await expect(service.validateForRegistration(dto)).resolves.toEqual({
      latitude: -15.763,
      longitude: -47.878,
      regionId: 1,
      categoryId: 2,
    });
  });

  it('prepares normalized occurrence data using fresh trusted registration validation', async () => {
    const image = {
      originalname: 'buraco.png',
      mimetype: 'image/png',
      size: 1024,
      buffer: Buffer.from('image'),
    };

    await expect(
      service.prepareOccurrence({
        ...dto,
        title: '  Buraco na via  ',
        description: '  Próximo ao cruzamento.  ',
        image,
      }),
    ).resolves.toEqual({
      title: 'Buraco na via',
      description: 'Próximo ao cruzamento.',
      latitude: -15.763,
      longitude: -47.878,
      regionId: 1,
      categoryId: 2,
      image,
    });
  });

  it('prepares occurrence data without an image', async () => {
    await expect(
      service.prepareOccurrence({
        ...dto,
        title: 'Buraco na via',
        description: 'Próximo ao cruzamento.',
      }),
    ).resolves.toEqual({
      title: 'Buraco na via',
      description: 'Próximo ao cruzamento.',
      latitude: -15.763,
      longitude: -47.878,
      regionId: 1,
      categoryId: 2,
    });
  });

  it('rejects an absent category', async () => {
    categories.findActiveById.mockResolvedValue(null);

    await expect(service.preflight(dto)).rejects.toThrow(
      new NotFoundException('Categoria não encontrada.'),
    );
    expect(regions.verifyCoordinates).not.toHaveBeenCalled();
  });

  it('rejects an inactive category', async () => {
    categories.findActiveById.mockResolvedValue({...category, isActive: false});

    await expect(service.preflight(dto)).rejects.toThrow(
      new BadRequestException('A categoria selecionada não está ativa.'),
    );
    expect(regions.verifyCoordinates).not.toHaveBeenCalled();
  });

  it.each([
    'LOCATION_NOT_FOUND',
    'INCONCLUSIVE_NEIGHBORHOOD',
    'REGION_NOT_ATTENDED',
  ] as const)('rejects a region verification failure: %s', async reason => {
    regions.verifyCoordinates.mockResolvedValue({
      allowed: false,
      reason,
      message: 'Região não confirmada.',
    });

    await expect(service.preflight(dto)).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });

  it('rejects an external region verification failure for safe retry', async () => {
    regions.verifyCoordinates.mockResolvedValue({
      allowed: false,
      reason: 'EXTERNAL_FAILURE',
      message: 'A consulta ao serviço de mapas falhou.',
    });

    await expect(service.preflight(dto)).rejects.toThrow(
      new UnprocessableEntityException({
        allowed: false,
        reason: 'EXTERNAL_FAILURE',
        message: 'A consulta ao serviço de mapas falhou.',
      }),
    );
  });
});
