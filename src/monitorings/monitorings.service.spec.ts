import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {Test} from '@nestjs/testing';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {NotificationService} from '../notification/notification.service.js';
import {PrismaService} from '../prisma/prisma.service.js';
import {CreateMonitoringDto} from './dto/create-monitoring.dto.js';
import {MonitoringsService} from './monitorings.service.js';

const criteria = (data: Pick<CreateMonitoringDto, 'regionId' | 'categoryId'>) =>
  data as CreateMonitoringDto;

describe('MonitoringsService', () => {
  let service: MonitoringsService;
  const notificationService = {
    sendNotification: vi.fn(),
  };
  const prisma = {
    region: {
      findUnique: vi.fn(),
    },
    category: {
      findUnique: vi.fn(),
    },
    followUp: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  };

  const activeRegion = {
    id: 1,
    name: 'Plano Piloto',
    municipality: 'Brasília',
    state: 'Distrito Federal',
    isActive: true,
  };

  const activeCategory = {
    id: 2,
    name: 'Buraco na Via',
    isActive: true,
  };

  const monitoringInclude = {
    region: {
      select: {
        id: true,
        name: true,
        municipality: true,
        state: true,
        isActive: true,
      },
    },
    category: {
      select: {
        id: true,
        name: true,
        isActive: true,
      },
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        MonitoringsService,
        {provide: PrismaService, useValue: prisma},
        {provide: NotificationService, useValue: notificationService},
      ],
    }).compile();
    service = module.get(MonitoringsService);
  });

  describe('create', () => {
    it('creates a monitoring with only regionId', async () => {
      const created = {
        id: 10,
        userId: 5,
        regionId: 1,
        categoryId: null,
        occurrenceId: null,
        isActive: true,
        createdAt: new Date('2026-11-28T17:00:00.000Z'),
        region: activeRegion,
        category: null,
      };
      prisma.region.findUnique.mockResolvedValue(activeRegion);
      prisma.followUp.findFirst.mockResolvedValue(null);
      prisma.followUp.create.mockResolvedValue(created);

      await expect(service.create(5, criteria({regionId: 1}))).resolves.toEqual(
        created,
      );
      expect(prisma.region.findUnique).toHaveBeenCalledExactlyOnceWith({
        where: {id: 1},
      });
      expect(prisma.category.findUnique).not.toHaveBeenCalled();
      expect(prisma.followUp.findFirst).toHaveBeenCalledExactlyOnceWith({
        where: {
          userId: 5,
          occurrenceId: null,
          isActive: true,
          regionId: 1,
          categoryId: null,
        },
      });
      expect(prisma.followUp.create).toHaveBeenCalledExactlyOnceWith({
        data: {
          userId: 5,
          regionId: 1,
          categoryId: null,
          occurrenceId: null,
          isActive: true,
        },
        include: monitoringInclude,
      });
    });

    it('creates a monitoring with only categoryId', async () => {
      const created = {
        id: 11,
        userId: 5,
        regionId: null,
        categoryId: 2,
        occurrenceId: null,
        isActive: true,
        createdAt: new Date('2026-11-28T17:00:00.000Z'),
        region: null,
        category: activeCategory,
      };
      prisma.category.findUnique.mockResolvedValue(activeCategory);
      prisma.followUp.findFirst.mockResolvedValue(null);
      prisma.followUp.create.mockResolvedValue(created);

      await expect(
        service.create(5, criteria({categoryId: 2})),
      ).resolves.toEqual(created);
      expect(prisma.region.findUnique).not.toHaveBeenCalled();
      expect(prisma.category.findUnique).toHaveBeenCalledExactlyOnceWith({
        where: {id: 2},
      });
      expect(prisma.followUp.create).toHaveBeenCalledExactlyOnceWith({
        data: {
          userId: 5,
          regionId: null,
          categoryId: 2,
          occurrenceId: null,
          isActive: true,
        },
        include: monitoringInclude,
      });
    });

    it('creates a monitoring combining regionId and categoryId', async () => {
      const created = {
        id: 12,
        userId: 5,
        regionId: 1,
        categoryId: 2,
        occurrenceId: null,
        isActive: true,
        createdAt: new Date('2026-11-28T17:00:00.000Z'),
        region: activeRegion,
        category: activeCategory,
      };
      prisma.region.findUnique.mockResolvedValue(activeRegion);
      prisma.category.findUnique.mockResolvedValue(activeCategory);
      prisma.followUp.findFirst.mockResolvedValue(null);
      prisma.followUp.create.mockResolvedValue(created);

      await expect(
        service.create(5, criteria({regionId: 1, categoryId: 2})),
      ).resolves.toEqual(created);
      expect(prisma.followUp.findFirst).toHaveBeenCalledExactlyOnceWith({
        where: {
          userId: 5,
          occurrenceId: null,
          isActive: true,
          regionId: 1,
          categoryId: 2,
        },
      });
      expect(prisma.followUp.create).toHaveBeenCalledExactlyOnceWith({
        data: {
          userId: 5,
          regionId: 1,
          categoryId: 2,
          occurrenceId: null,
          isActive: true,
        },
        include: monitoringInclude,
      });
    });

    it('rejects creating a monitoring without regionId or categoryId', async () => {
      await expect(service.create(5, criteria({}))).rejects.toThrow(
        new BadRequestException(
          'Informe ao menos uma região ou categoria para monitorar.',
        ),
      );
      expect(prisma.followUp.create).not.toHaveBeenCalled();
    });

    it('rejects when region does not exist', async () => {
      prisma.region.findUnique.mockResolvedValue(null);

      await expect(service.create(5, criteria({regionId: 99}))).rejects.toThrow(
        new NotFoundException('Região não encontrada.'),
      );
      expect(prisma.followUp.create).not.toHaveBeenCalled();
    });

    it('rejects when region is inactive', async () => {
      prisma.region.findUnique.mockResolvedValue({
        ...activeRegion,
        isActive: false,
      });

      await expect(service.create(5, criteria({regionId: 1}))).rejects.toThrow(
        new BadRequestException('A região selecionada não está ativa.'),
      );
      expect(prisma.followUp.create).not.toHaveBeenCalled();
    });

    it('rejects when category does not exist', async () => {
      prisma.category.findUnique.mockResolvedValue(null);

      await expect(
        service.create(5, criteria({categoryId: 99})),
      ).rejects.toThrow(new NotFoundException('Categoria não encontrada.'));
      expect(prisma.followUp.create).not.toHaveBeenCalled();
    });

    it('rejects when category is inactive', async () => {
      prisma.category.findUnique.mockResolvedValue({
        ...activeCategory,
        isActive: false,
      });

      await expect(
        service.create(5, criteria({categoryId: 2})),
      ).rejects.toThrow(
        new BadRequestException('A categoria selecionada não está ativa.'),
      );
      expect(prisma.followUp.create).not.toHaveBeenCalled();
    });

    it('rejects duplicate active monitoring for the same user and criteria', async () => {
      prisma.region.findUnique.mockResolvedValue(activeRegion);
      prisma.category.findUnique.mockResolvedValue(activeCategory);
      prisma.followUp.findFirst.mockResolvedValue({id: 12});

      await expect(
        service.create(5, criteria({regionId: 1, categoryId: 2})),
      ).rejects.toThrow(
        new ConflictException(
          'Monitoramento já configurado para estes critérios.',
        ),
      );
      expect(prisma.followUp.create).not.toHaveBeenCalled();
    });
  });

  describe('notifyOnNewOccurrence', () => {
    const occurrence = {
      id: 42,
      regionId: 1,
      categoryId: 2,
      description: 'Buraco próximo à esquina',
    };

    it.each([
      ['region only', {regionId: 1, categoryId: null}],
      ['category only', {regionId: null, categoryId: 2}],
      ['region and category', {regionId: 1, categoryId: 2}],
    ])('selects a recipient monitoring %s', async (_label, criteria) => {
      prisma.followUp.findMany.mockResolvedValue([
        {userId: 5, isActive: true, occurrenceId: null, ...criteria},
      ]);

      await service.notifyOnNewOccurrence(occurrence);

      expect(prisma.followUp.findMany).toHaveBeenCalledExactlyOnceWith({
        where: {
          isActive: true,
          occurrenceId: null,
          AND: [
            {OR: [{regionId: 1}, {regionId: null}]},
            {OR: [{categoryId: 2}, {categoryId: null}]},
          ],
        },
        select: {
          userId: true,
          isActive: true,
          occurrenceId: true,
          regionId: true,
          categoryId: true,
        },
        distinct: ['userId'],
      });
      expect(
        notificationService.sendNotification,
      ).toHaveBeenCalledExactlyOnceWith(
        5,
        'Nova ocorrência monitorada',
        'Uma nova ocorrência foi registrada nos seus monitoramentos: Buraco próximo à esquina (ocorrência #42).',
      );
    });

    it('requires both criteria when a monitoring combines region and category', async () => {
      prisma.followUp.findMany.mockResolvedValue([
        {
          userId: 5,
          isActive: true,
          occurrenceId: null,
          regionId: 1,
          categoryId: 3,
        },
        {
          userId: 6,
          isActive: true,
          occurrenceId: null,
          regionId: 9,
          categoryId: 2,
        },
      ]);

      await service.notifyOnNewOccurrence(occurrence);

      expect(notificationService.sendNotification).not.toHaveBeenCalled();
    });

    it('ignores inactive, occurrence-specific, and unrelated monitorings', async () => {
      prisma.followUp.findMany.mockResolvedValue([
        {
          userId: 5,
          isActive: false,
          occurrenceId: null,
          regionId: 1,
          categoryId: null,
        },
        {
          userId: 6,
          isActive: true,
          occurrenceId: 42,
          regionId: 1,
          categoryId: null,
        },
        {
          userId: 7,
          isActive: true,
          occurrenceId: null,
          regionId: 9,
          categoryId: 3,
        },
      ]);

      await service.notifyOnNewOccurrence(occurrence);

      expect(notificationService.sendNotification).not.toHaveBeenCalled();
    });

    it('deduplicates users matching multiple monitorings', async () => {
      prisma.followUp.findMany.mockResolvedValue([
        {
          userId: 5,
          isActive: true,
          occurrenceId: null,
          regionId: 1,
          categoryId: null,
        },
        {
          userId: 5,
          isActive: true,
          occurrenceId: null,
          regionId: null,
          categoryId: 2,
        },
        {
          userId: 7,
          isActive: true,
          occurrenceId: null,
          regionId: 1,
          categoryId: 2,
        },
        {
          userId: 5,
          isActive: true,
          occurrenceId: null,
          regionId: 1,
          categoryId: 2,
        },
      ]);

      await service.notifyOnNewOccurrence(occurrence);

      expect(notificationService.sendNotification).toHaveBeenCalledTimes(2);
      expect(notificationService.sendNotification).toHaveBeenCalledWith(
        5,
        expect.any(String),
        expect.any(String),
      );
      expect(notificationService.sendNotification).toHaveBeenCalledWith(
        7,
        expect.any(String),
        expect.any(String),
      );
    });

    it('does not send notifications when no monitor matches', async () => {
      prisma.followUp.findMany.mockResolvedValue([]);

      await service.notifyOnNewOccurrence(occurrence);

      expect(notificationService.sendNotification).not.toHaveBeenCalled();
    });
  });

  describe('findAllByUser', () => {
    it('lists active monitorings scoped to the authenticated user', async () => {
      const items = [
        {
          id: 12,
          userId: 5,
          regionId: 1,
          categoryId: 2,
          occurrenceId: null,
          isActive: true,
          createdAt: new Date('2026-11-28T17:00:00.000Z'),
          region: activeRegion,
          category: activeCategory,
        },
      ];
      prisma.followUp.findMany.mockResolvedValue(items);

      await expect(service.findAllByUser(5)).resolves.toEqual(items);
      expect(prisma.followUp.findMany).toHaveBeenCalledExactlyOnceWith({
        where: {
          userId: 5,
          occurrenceId: null,
          isActive: true,
        },
        orderBy: [{createdAt: 'desc'}, {id: 'desc'}],
        include: monitoringInclude,
      });
    });
  });

  describe('findOneByUser', () => {
    it('returns the monitoring when it belongs to the user', async () => {
      const item = {
        id: 12,
        userId: 5,
        regionId: 1,
        categoryId: null,
        occurrenceId: null,
        isActive: true,
        createdAt: new Date('2026-11-28T17:00:00.000Z'),
        region: activeRegion,
        category: null,
      };
      prisma.followUp.findFirst.mockResolvedValue(item);

      await expect(service.findOneByUser(5, 12)).resolves.toEqual(item);
      expect(prisma.followUp.findFirst).toHaveBeenCalledExactlyOnceWith({
        where: {id: 12, occurrenceId: null},
        include: monitoringInclude,
      });
    });

    it('throws NotFoundException when monitoring does not exist', async () => {
      prisma.followUp.findFirst.mockResolvedValue(null);

      await expect(service.findOneByUser(5, 999)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('throws ForbiddenException when monitoring belongs to another user', async () => {
      prisma.followUp.findFirst.mockResolvedValue({
        id: 12,
        userId: 9,
        regionId: 1,
        categoryId: null,
        occurrenceId: null,
        isActive: true,
        createdAt: new Date('2026-11-28T17:00:00.000Z'),
        region: activeRegion,
        category: null,
      });

      await expect(service.findOneByUser(5, 12)).rejects.toThrow(
        new ForbiddenException(
          'Você não tem permissão para acessar este monitoramento.',
        ),
      );
    });
  });
});
