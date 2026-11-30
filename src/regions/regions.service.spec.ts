import {BadRequestException, NotFoundException} from '@nestjs/common';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {MapasService} from '../maps/maps.service.js';
import {PrismaService} from '../prisma/prisma.service.js';
import {RegionsService} from './regions.service.js';

describe('RegionsService', () => {
  const prisma = {
    region: {
      findMany: vi.fn(),
      upsert: vi.fn(),
      update: vi.fn(),
    },
  };
  const maps = {
    searchRegions: vi.fn(),
    reverseGeocode: vi.fn(),
  };
  let service: RegionsService;

  const baseLocation = {
    coordinates: {latitude: -15.763, longitude: -47.878},
    provider: 'nominatim',
    displayAddress: 'Asa Norte, Brasília, Distrito Federal, Brasil',
    neighborhood: {name: 'Asa Norte', sourceField: 'suburb'},
    municipality: 'Brasília',
    state: 'Distrito Federal',
    stateCode: 'BR-DF',
    countryCode: 'br',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    service = new RegionsService(
      prisma as unknown as PrismaService,
      maps as unknown as MapasService,
    );
  });

  it('returns only recognized neighborhoods with geographic context', async () => {
    maps.searchRegions.mockResolvedValue([
      {
        providerId: '123',
        name: 'Asa Norte',
        municipality: 'Brasília',
        state: 'Distrito Federal',
      },
    ]);

    await expect(service.search('Asa Norte')).resolves.toEqual([
      {
        providerId: '123',
        name: 'Asa Norte',
        municipality: 'Brasília',
        state: 'Distrito Federal',
      },
    ]);
    expect(maps.searchRegions).toHaveBeenCalledWith('Asa Norte');
  });

  it('activates a recognized region without trusting the display text', async () => {
    prisma.region.upsert.mockResolvedValue({id: 1, isActive: true});

    await service.activate({
      providerId: ' 123 ',
      name: ' Asa Norte ',
      municipality: ' Brasília ',
      state: ' Distrito Federal ',
    });

    expect(prisma.region.upsert).toHaveBeenCalledWith({
      where: {providerId: '123'},
      create: {
        providerId: '123',
        name: 'Asa Norte',
        municipality: 'Brasília',
        state: 'Distrito Federal',
        isActive: true,
      },
      update: {isActive: true},
    });
  });

  it('maps missing regions to a not found response', async () => {
    prisma.region.update.mockRejectedValue({code: 'P2025'});
    await expect(service.deactivate(99)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('allows coordinates inside an active attended neighborhood with accent/case normalization', async () => {
    maps.reverseGeocode.mockResolvedValue({
      success: true,
      location: {
        ...baseLocation,
        neighborhood: {name: '  jardim botânico  ', sourceField: 'suburb'},
        municipality: 'brasília',
        state: 'Distrito Federal',
        displayAddress: 'Jardim Botânico, Brasília, DF',
      },
    });
    prisma.region.findMany.mockResolvedValue([
      {
        id: 7,
        providerId: 'rel-7',
        name: 'Jardim Botanico',
        municipality: 'Brasilia',
        state: 'Distrito Federal',
        isActive: true,
      },
    ]);

    const result = await service.verifyCoordinates({
      latitude: -15.87,
      longitude: -47.82,
    });

    expect(maps.reverseGeocode).toHaveBeenCalledWith({
      latitude: -15.87,
      longitude: -47.82,
    });
    expect(result).toEqual({
      allowed: true,
      region: {
        id: 7,
        providerId: 'rel-7',
        name: 'Jardim Botanico',
        municipality: 'Brasilia',
        state: 'Distrito Federal',
        isActive: true,
      },
      location: {
        neighborhood: 'jardim botânico',
        municipality: 'brasília',
        state: 'Distrito Federal',
        displayAddress: 'Jardim Botânico, Brasília, DF',
      },
    });
  });

  it('uses municipality as region when neighborhood is unavailable', async () => {
    maps.reverseGeocode.mockResolvedValue({
      success: true,
      location: {
        ...baseLocation,
        neighborhood: null,
        municipality: 'Samambaia',
        displayAddress: 'QR 115, Samambaia, Distrito Federal, Brasil',
      },
    });
    prisma.region.findMany.mockResolvedValue([
      {
        id: 8,
        providerId: 'samambaia',
        name: 'Samambaia',
        municipality: 'Samambaia',
        state: 'Distrito Federal',
        isActive: true,
      },
    ]);

    await expect(
      service.verifyCoordinates({latitude: -15.878, longitude: -48.09}),
    ).resolves.toEqual({
      allowed: true,
      region: {
        id: 8,
        providerId: 'samambaia',
        name: 'Samambaia',
        municipality: 'Samambaia',
        state: 'Distrito Federal',
        isActive: true,
      },
      location: {
        neighborhood: 'Samambaia',
        municipality: 'Samambaia',
        state: 'Distrito Federal',
        displayAddress: 'QR 115, Samambaia, Distrito Federal, Brasil',
      },
    });
  });

  it('denies coordinates in an inactive region', async () => {
    maps.reverseGeocode.mockResolvedValue({
      success: true,
      location: baseLocation,
    });
    prisma.region.findMany.mockResolvedValue([
      {
        id: 1,
        providerId: '123',
        name: 'Asa Norte',
        municipality: 'Brasília',
        state: 'Distrito Federal',
        isActive: false,
      },
    ]);

    const result = await service.verifyCoordinates({
      latitude: -15.763,
      longitude: -47.878,
    });

    expect(result).toEqual({
      allowed: false,
      reason: 'REGION_NOT_ATTENDED',
      message: expect.any(String),
      location: {
        neighborhood: 'Asa Norte',
        municipality: 'Brasília',
        state: 'Distrito Federal',
        displayAddress: 'Asa Norte, Brasília, Distrito Federal, Brasil',
      },
    });
  });

  it('denies coordinates in an unlisted neighborhood', async () => {
    maps.reverseGeocode.mockResolvedValue({
      success: true,
      location: {
        ...baseLocation,
        neighborhood: {name: 'Lago Sul', sourceField: 'suburb'},
      },
    });
    prisma.region.findMany.mockResolvedValue([
      {
        id: 1,
        providerId: '123',
        name: 'Asa Norte',
        municipality: 'Brasília',
        state: 'Distrito Federal',
        isActive: true,
      },
    ]);

    const result = await service.verifyCoordinates({
      latitude: -15.83,
      longitude: -47.87,
    });

    expect(result).toEqual({
      allowed: false,
      reason: 'REGION_NOT_ATTENDED',
      message: expect.any(String),
      location: {
        neighborhood: 'Lago Sul',
        municipality: 'Brasília',
        state: 'Distrito Federal',
        displayAddress: 'Asa Norte, Brasília, Distrito Federal, Brasil',
      },
    });
  });

  it('does not confuse homonymous neighborhoods in different municipalities or states', async () => {
    maps.reverseGeocode.mockResolvedValue({
      success: true,
      location: {
        ...baseLocation,
        neighborhood: {name: 'Centro', sourceField: 'suburb'},
        municipality: 'São Paulo',
        state: 'São Paulo',
        displayAddress: 'Centro, São Paulo, SP',
      },
    });
    prisma.region.findMany.mockResolvedValue([
      {
        id: 2,
        providerId: '200',
        name: 'Centro',
        municipality: 'Goiânia',
        state: 'Goiás',
        isActive: true,
      },
    ]);

    const result = await service.verifyCoordinates({
      latitude: -23.55,
      longitude: -46.63,
    });

    expect(result).toEqual({
      allowed: false,
      reason: 'REGION_NOT_ATTENDED',
      message: expect.any(String),
      location: {
        neighborhood: 'Centro',
        municipality: 'São Paulo',
        state: 'São Paulo',
        displayAddress: 'Centro, São Paulo, SP',
      },
    });
  });

  it('matches the right region among homonymous neighborhoods across cities', async () => {
    maps.reverseGeocode.mockResolvedValue({
      success: true,
      location: {
        ...baseLocation,
        neighborhood: {name: 'Centro', sourceField: 'suburb'},
        municipality: 'Goiânia',
        state: 'Goiás',
        displayAddress: 'Centro, Goiânia, GO',
      },
    });
    prisma.region.findMany.mockResolvedValue([
      {
        id: 2,
        providerId: '200',
        name: 'Centro',
        municipality: 'São Paulo',
        state: 'São Paulo',
        isActive: true,
      },
      {
        id: 3,
        providerId: '300',
        name: 'Centro',
        municipality: 'Goiânia',
        state: 'Goiás',
        isActive: true,
      },
    ]);

    const result = await service.verifyCoordinates({
      latitude: -16.68,
      longitude: -49.25,
    });

    expect(result).toEqual({
      allowed: true,
      region: {
        id: 3,
        providerId: '300',
        name: 'Centro',
        municipality: 'Goiânia',
        state: 'Goiás',
        isActive: true,
      },
      location: {
        neighborhood: 'Centro',
        municipality: 'Goiânia',
        state: 'Goiás',
        displayAddress: 'Centro, Goiânia, GO',
      },
    });
  });

  it('uses municipality when provider returns null or blank neighborhood', async () => {
    maps.reverseGeocode.mockResolvedValue({
      success: true,
      location: {
        ...baseLocation,
        neighborhood: null,
      },
    });

    const result = await service.verifyCoordinates({
      latitude: -15.79,
      longitude: -47.88,
    });

    expect(result).toEqual({
      allowed: false,
      reason: 'REGION_NOT_ATTENDED',
      message: expect.any(String),
      location: {
        neighborhood: 'Brasília',
        municipality: 'Brasília',
        state: 'Distrito Federal',
        displayAddress: 'Asa Norte, Brasília, Distrito Federal, Brasil',
      },
    });

    maps.reverseGeocode.mockResolvedValueOnce({
      success: true,
      location: {
        ...baseLocation,
        neighborhood: {name: '   ', sourceField: 'suburb'},
      },
    });

    await expect(
      service.verifyCoordinates({latitude: -15.79, longitude: -47.88}),
    ).resolves.toEqual({
      allowed: false,
      reason: 'REGION_NOT_ATTENDED',
      message: expect.any(String),
      location: {
        neighborhood: 'Brasília',
        municipality: 'Brasília',
        state: 'Distrito Federal',
        displayAddress: 'Asa Norte, Brasília, Distrito Federal, Brasil',
      },
    });
    expect(prisma.region.findMany).toHaveBeenCalledTimes(2);
  });

  it('returns INCONCLUSIVE_NEIGHBORHOOD when municipality or state context is missing for a matching region', async () => {
    maps.reverseGeocode.mockResolvedValueOnce({
      success: true,
      location: {
        ...baseLocation,
        municipality: null,
        state: 'Distrito Federal',
      },
    });
    prisma.region.findMany.mockResolvedValue([
      {
        id: 1,
        providerId: '123',
        name: 'Asa Norte',
        municipality: 'Brasília',
        state: 'Distrito Federal',
        isActive: true,
      },
    ]);

    await expect(
      service.verifyCoordinates({latitude: -15.763, longitude: -47.878}),
    ).resolves.toEqual({
      allowed: false,
      reason: 'INCONCLUSIVE_NEIGHBORHOOD',
      message: expect.any(String),
      location: {
        neighborhood: 'Asa Norte',
        municipality: null,
        state: 'Distrito Federal',
        displayAddress: 'Asa Norte, Brasília, Distrito Federal, Brasil',
      },
    });

    maps.reverseGeocode.mockResolvedValueOnce({
      success: true,
      location: {
        ...baseLocation,
        municipality: 'Brasília',
        state: null,
      },
    });

    await expect(
      service.verifyCoordinates({latitude: -15.763, longitude: -47.878}),
    ).resolves.toEqual({
      allowed: false,
      reason: 'INCONCLUSIVE_NEIGHBORHOOD',
      message: expect.any(String),
      location: {
        neighborhood: 'Asa Norte',
        municipality: 'Brasília',
        state: null,
        displayAddress: 'Asa Norte, Brasília, Distrito Federal, Brasil',
      },
    });
  });

  it('matches active region when stored municipality and state are null', async () => {
    maps.reverseGeocode.mockResolvedValue({
      success: true,
      location: {
        ...baseLocation,
        municipality: null,
        state: null,
      },
    });
    prisma.region.findMany.mockResolvedValue([
      {
        id: 10,
        providerId: null,
        name: 'Asa Norte',
        municipality: null,
        state: null,
        isActive: true,
      },
    ]);

    await expect(
      service.verifyCoordinates({latitude: -15.763, longitude: -47.878}),
    ).resolves.toEqual({
      allowed: true,
      region: {
        id: 10,
        providerId: null,
        name: 'Asa Norte',
        municipality: null,
        state: null,
        isActive: true,
      },
      location: {
        neighborhood: 'Asa Norte',
        municipality: null,
        state: null,
        displayAddress: 'Asa Norte, Brasília, Distrito Federal, Brasil',
      },
    });
  });

  it('returns LOCATION_NOT_FOUND when reverse geocoding finds no address', async () => {
    maps.reverseGeocode.mockResolvedValue({
      success: false,
      code: 'LOCATION_NOT_FOUND',
    });

    const result = await service.verifyCoordinates({
      latitude: 0,
      longitude: 0,
    });

    expect(result).toEqual({
      allowed: false,
      reason: 'LOCATION_NOT_FOUND',
      message: expect.any(String),
    });
  });

  it('returns EXTERNAL_FAILURE when map provider is unavailable or throws', async () => {
    maps.reverseGeocode.mockResolvedValueOnce({
      success: false,
      code: 'MAP_PROVIDER_UNAVAILABLE',
    });

    await expect(
      service.verifyCoordinates({latitude: -15.763, longitude: -47.878}),
    ).resolves.toEqual({
      allowed: false,
      reason: 'EXTERNAL_FAILURE',
      message: expect.any(String),
    });

    maps.reverseGeocode.mockRejectedValueOnce(new Error('network error'));

    await expect(
      service.verifyCoordinates({latitude: -15.763, longitude: -47.878}),
    ).resolves.toEqual({
      allowed: false,
      reason: 'EXTERNAL_FAILURE',
      message: expect.any(String),
    });
  });

  it('throws BadRequestException when map provider reports INVALID_COORDINATES', async () => {
    maps.reverseGeocode.mockResolvedValue({
      success: false,
      code: 'INVALID_COORDINATES',
    });

    await expect(
      service.verifyCoordinates({latitude: 999, longitude: 0}),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
