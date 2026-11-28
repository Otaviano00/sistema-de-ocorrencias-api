import {ConflictException, NotFoundException} from '@nestjs/common';
import {Test} from '@nestjs/testing';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {PrismaService} from '../prisma/prisma.service.js';
import {OccurrencesService} from './occurrences.service.js';

describe('OccurrencesService', () => {
  let service: OccurrencesService;
  const prisma = {
    occurrence: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  };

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
});
