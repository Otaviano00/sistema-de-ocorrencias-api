import {ConflictException, NotFoundException} from '@nestjs/common';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {PrismaService} from '../prisma/prisma.service.js';
import {OccurrenceFollowUpsService} from './occurrence-follow-ups.service.js';

describe('OccurrenceFollowUpsService', () => {
  const prisma = {
    occurrence: {findUnique: vi.fn()},
    followUp: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  };
  let service: OccurrenceFollowUpsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new OccurrenceFollowUpsService(
      prisma as unknown as PrismaService,
    );
  });

  it('lists only active pending occurrence follow-ups for the user', async () => {
    prisma.followUp.findMany.mockResolvedValue([]);
    await service.list(7);
    expect(prisma.followUp.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 7,
          occurrenceId: {not: null},
          isActive: true,
          occurrence: {status: 'PENDING'},
        },
      }),
    );
  });

  it('creates, reactivates or idempotently returns a follow-up', async () => {
    prisma.occurrence.findUnique.mockResolvedValue({id: 3, status: 'PENDING'});
    prisma.followUp.findFirst.mockResolvedValueOnce(null);
    prisma.followUp.create.mockResolvedValue({id: 1, isActive: true});
    await expect(service.follow(7, 3)).resolves.toEqual({
      id: 1,
      isActive: true,
    });

    prisma.followUp.findFirst.mockResolvedValueOnce({id: 2, isActive: false});
    prisma.followUp.update.mockResolvedValue({id: 2, isActive: true});
    await expect(service.follow(7, 3)).resolves.toEqual({
      id: 2,
      isActive: true,
    });

    prisma.followUp.findFirst.mockResolvedValueOnce({id: 2, isActive: true});
    await expect(service.follow(7, 3)).resolves.toEqual({
      id: 2,
      isActive: true,
    });
  });

  it('rejects missing or concluded occurrences', async () => {
    prisma.occurrence.findUnique.mockResolvedValueOnce(null);
    await expect(service.follow(7, 99)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    prisma.occurrence.findUnique.mockResolvedValueOnce({
      id: 4,
      status: 'CONCLUDED',
    });
    await expect(service.follow(7, 4)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('cancels only the authenticated user follow-up', async () => {
    prisma.followUp.findFirst.mockResolvedValue({
      id: 8,
      userId: 7,
      isActive: true,
    });
    prisma.followUp.update.mockResolvedValue({id: 8, isActive: false});
    await expect(service.cancel(7, 3)).resolves.toEqual({
      id: 8,
      isActive: false,
    });
    expect(prisma.followUp.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({where: {userId: 7, occurrenceId: 3}}),
    );
  });
});
