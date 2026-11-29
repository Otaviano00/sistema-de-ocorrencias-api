import {ConflictException, NotFoundException} from '@nestjs/common';
import {Test} from '@nestjs/testing';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {Prisma} from '../generated/prisma/client.js';
import {MonitoringsService} from '../monitorings/monitorings.service.js';
import {OccurrenceRegistrationService} from '../occurrence-registration/occurrence-registration.service.js';
import {PrismaService} from '../prisma/prisma.service.js';
import {OCCURRENCE_NOTIFIER} from './occurrence-notifier.js';
import {OccurrencesService} from './occurrences.service.js';

describe('OccurrencesService', () => {
  let service: OccurrencesService;
  const prisma = {
    occurrence: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
  };
  const notifier = {notifyCompletion: vi.fn()};

  const pendingOccurrence = {
    id: 7,
    title: 'Buraco na via',
    description: 'Buraco próximo à faixa de pedestres.',
    status: 'PENDING',
    validated: false,
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        OccurrencesService,
        {provide: PrismaService, useValue: prisma},
        {provide: OccurrenceRegistrationService, useValue: {}},
        {provide: MonitoringsService, useValue: {}},
        {provide: OCCURRENCE_NOTIFIER, useValue: notifier},
        {provide: OccurrenceRegistrationService, useValue: {}},
        {provide: MonitoringsService, useValue: {}},
      ],
    }).compile();
    service = module.get(OccurrencesService);
  });

  it('validates a pending occurrence without changing its status', async () => {
    prisma.occurrence.findUnique.mockResolvedValue(pendingOccurrence);
    prisma.occurrence.update.mockResolvedValue({
      ...pendingOccurrence,
      validated: true,
    });

    await expect(service.validate(7)).resolves.toEqual({
      ...pendingOccurrence,
      validated: true,
    });
    expect(prisma.occurrence.findUnique).toHaveBeenCalledExactlyOnceWith({
      where: {id: 7},
    });
    expect(prisma.occurrence.update).toHaveBeenCalledExactlyOnceWith({
      where: {id: 7},
      data: {validated: true},
    });
  });

  it('does not write again when a pending occurrence is already validated', async () => {
    const validatedOccurrence = {...pendingOccurrence, validated: true};
    prisma.occurrence.findUnique.mockResolvedValue(validatedOccurrence);

    await expect(service.validate(7)).resolves.toEqual(validatedOccurrence);
    expect(prisma.occurrence.update).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when the occurrence does not exist', async () => {
    prisma.occurrence.findUnique.mockResolvedValue(null);

    await expect(service.validate(999)).rejects.toThrow(
      new NotFoundException('Ocorrência não encontrada.'),
    );
    expect(prisma.occurrence.update).not.toHaveBeenCalled();
  });

  it('blocks validation of a concluded occurrence', async () => {
    prisma.occurrence.findUnique.mockResolvedValue({
      ...pendingOccurrence,
      status: 'CONCLUDED',
    });

    await expect(service.validate(7)).rejects.toThrow(
      new ConflictException('Não é possível validar uma ocorrência concluída.'),
    );
    expect(prisma.occurrence.update).not.toHaveBeenCalled();
  });

  describe('conclude', () => {
    it('atomically concludes a validated pending occurrence', async () => {
      const concludedAt = new Date('2026-11-29T12:00:00.000Z');
      vi.useFakeTimers();
      vi.setSystemTime(concludedAt);
      prisma.occurrence.updateMany = vi.fn().mockResolvedValue({count: 1});
      prisma.occurrence.findUnique.mockResolvedValue({
        ...pendingOccurrence,
        createdBy: 42,
        validated: true,
        status: 'CONCLUDED',
        concludedAt,
      });
      notifier.notifyCompletion.mockResolvedValue(undefined);

      await expect(service.conclude(7)).resolves.toEqual({
        ...pendingOccurrence,
        createdBy: 42,
        validated: true,
        status: 'CONCLUDED',
        concludedAt,
      });
      expect(notifier.notifyCompletion).toHaveBeenCalledExactlyOnceWith(
        42,
        'Buraco na via',
      );
      expect(prisma.occurrence.updateMany).toHaveBeenCalledExactlyOnceWith({
        where: {id: 7, status: 'PENDING', validated: true},
        data: {status: 'CONCLUDED', concludedAt},
      });
      vi.useRealTimers();
    });

    it('keeps the conclusion successful when notification fails', async () => {
      prisma.occurrence.updateMany.mockResolvedValue({count: 1});
      prisma.occurrence.findUnique.mockResolvedValue({
        ...pendingOccurrence,
        createdBy: 42,
        validated: true,
        status: 'CONCLUDED',
      });
      notifier.notifyCompletion.mockRejectedValue(
        new Error('email unavailable'),
      );

      await expect(service.conclude(7)).resolves.toMatchObject({
        id: 7,
        status: 'CONCLUDED',
      });
      await Promise.resolve();
    });

    it('rejects an occurrence that is not validated', async () => {
      prisma.occurrence.updateMany = vi.fn().mockResolvedValue({count: 0});
      prisma.occurrence.findUnique.mockResolvedValue(pendingOccurrence);

      await expect(service.conclude(7)).rejects.toThrow(
        new ConflictException(
          'Somente ocorrências validadas podem ser concluídas.',
        ),
      );
    });

    it('returns 404 when the occurrence disappears after transition', async () => {
      prisma.occurrence.updateMany.mockResolvedValue({count: 1});
      prisma.occurrence.findUnique.mockResolvedValue(null);

      await expect(service.conclude(7)).rejects.toThrow(
        new NotFoundException('Ocorrência não encontrada.'),
      );
    });

    it('concludes without a configured notifier', async () => {
      const module = await Test.createTestingModule({
        providers: [
          OccurrencesService,
          {provide: PrismaService, useValue: prisma},
          {provide: OccurrenceRegistrationService, useValue: {}},
          {provide: MonitoringsService, useValue: {}},
        ],
      }).compile();
      const serviceWithoutNotifier = module.get(OccurrencesService);
      prisma.occurrence.updateMany.mockResolvedValue({count: 1});
      prisma.occurrence.findUnique.mockResolvedValue({
        ...pendingOccurrence,
        createdBy: 42,
        validated: true,
        status: 'CONCLUDED',
      });

      await expect(serviceWithoutNotifier.conclude(7)).resolves.toMatchObject({
        status: 'CONCLUDED',
      });
    });

    it('returns 409 when the occurrence was already concluded', async () => {
      prisma.occurrence.updateMany = vi.fn().mockResolvedValue({count: 0});
      prisma.occurrence.findUnique.mockResolvedValue({
        ...pendingOccurrence,
        validated: true,
        status: 'CONCLUDED',
        concludedAt: new Date(),
      });

      await expect(service.conclude(7)).rejects.toThrow(
        new ConflictException('A ocorrência já está concluída.'),
      );
    });

    it('returns 404 when the occurrence does not exist', async () => {
      prisma.occurrence.updateMany = vi.fn().mockResolvedValue({count: 0});
      prisma.occurrence.findUnique.mockResolvedValue(null);

      await expect(service.conclude(999)).rejects.toThrow(
        new NotFoundException('Ocorrência não encontrada.'),
      );
    });
  });
});

const dto = {
  title: ' Buraco na via ',
  description: ' Próximo ao semáforo. ',
  latitude: -15.763,
  longitude: -47.878,
  categoryId: 2,
  image: {
    originalname: 'foto.jpg',
    mimetype: 'image/jpeg',
    size: 100,
    buffer: Buffer.from('image'),
  },
};
const persisted = {
  id: 9,
  title: 'Buraco na via',
  description: 'Próximo ao semáforo.',
  status: 'PENDING',
  latitude: -15.763,
  longitude: -47.878,
  createdBy: 10,
  categoryId: 2,
  regionId: 1,
  cover: 'foto.jpg',
  createdAt: new Date('2026-11-29T12:00:00Z'),
  requestKey: 'request-1',
};

describe('OccurrencesService creation', () => {
  let prisma: {
    $transaction: ReturnType<typeof vi.fn>;
    occurrence: {findUnique: ReturnType<typeof vi.fn>};
  };
  let transaction: {
    occurrence: {
      create: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
    };
  };
  let registration: {prepareOccurrence: ReturnType<typeof vi.fn>};
  let monitorings: {notifyOnNewOccurrence: ReturnType<typeof vi.fn>};
  let service: OccurrencesService;

  beforeEach(() => {
    transaction = {
      occurrence: {
        create: vi.fn().mockResolvedValue(persisted),
        findUnique: vi.fn(),
      },
    };
    prisma = {
      occurrence: {findUnique: vi.fn().mockResolvedValue(null)},
      $transaction: vi.fn(async callback => callback(transaction)),
    };
    registration = {
      prepareOccurrence: vi.fn().mockResolvedValue({
        title: 'Buraco na via',
        description: 'Próximo ao semáforo.',
        latitude: dto.latitude,
        longitude: dto.longitude,
        categoryId: dto.categoryId,
        regionId: 1,
        image: dto.image,
      }),
    };
    monitorings = {notifyOnNewOccurrence: vi.fn().mockResolvedValue(undefined)};
    service = new OccurrencesService(
      prisma as unknown as PrismaService,
      registration as unknown as OccurrenceRegistrationService,
      monitorings as unknown as MonitoringsService,
    );
  });

  it('prepares, revalidates and persists atomically for the authenticated author', async () => {
    await expect(service.create(10, dto, 'request-1')).resolves.toEqual(
      persisted,
    );

    expect(registration.prepareOccurrence).toHaveBeenCalledExactlyOnceWith(dto);
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(transaction.occurrence.create).toHaveBeenCalledExactlyOnceWith({
      data: {
        title: 'Buraco na via',
        description: 'Próximo ao semáforo.',
        status: 'PENDING',
        createdBy: 10,
        categoryId: 2,
        regionId: 1,
        latitude: -15.763,
        longitude: -47.878,
        cover: 'foto.jpg',
        requestKey: 'request-1',
      },
    });
    expect(monitorings.notifyOnNewOccurrence).toHaveBeenCalledExactlyOnceWith(
      persisted,
    );
  });

  it('returns an existing request without preparing or notifying again', async () => {
    prisma.occurrence.findUnique.mockResolvedValue(persisted);

    await expect(service.create(10, dto, 'request-1')).resolves.toEqual(
      persisted,
    );
    expect(registration.prepareOccurrence).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(monitorings.notifyOnNewOccurrence).not.toHaveBeenCalled();
  });

  it('recovers a concurrent duplicate using the unique author and key', async () => {
    const duplicate = new Prisma.PrismaClientKnownRequestError('duplicate', {
      code: 'P2002',
      clientVersion: 'test',
      meta: {target: ['created_by', 'request_key']},
    });
    transaction.occurrence.create.mockRejectedValue(duplicate);
    prisma.occurrence.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(persisted);

    await expect(service.create(10, dto, 'request-1')).resolves.toEqual(
      persisted,
    );
    expect(monitorings.notifyOnNewOccurrence).not.toHaveBeenCalled();
  });

  it('does not notify when persistence fails', async () => {
    transaction.occurrence.create.mockRejectedValue(
      new Error('database unavailable'),
    );

    await expect(service.create(10, dto, 'request-1')).rejects.toThrow(
      'database unavailable',
    );
    expect(monitorings.notifyOnNewOccurrence).not.toHaveBeenCalled();
  });

  it('does not persist when registration preparation fails', async () => {
    registration.prepareOccurrence.mockRejectedValue(new Error('inactive'));

    await expect(service.create(10, dto, 'request-1')).rejects.toThrow(
      'inactive',
    );
    expect(transaction.occurrence.create).not.toHaveBeenCalled();
    expect(monitorings.notifyOnNewOccurrence).not.toHaveBeenCalled();
  });
});
