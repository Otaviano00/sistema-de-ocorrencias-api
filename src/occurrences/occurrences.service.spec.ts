import {ConflictException, NotFoundException} from '@nestjs/common';
import {Test} from '@nestjs/testing';
import {beforeEach, describe, expect, it, vi} from 'vitest';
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
        {provide: OCCURRENCE_NOTIFIER, useValue: notifier},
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
