import {ConflictException, Injectable, NotFoundException} from '@nestjs/common';
import {PrismaService} from '../prisma/prisma.service.js';

const occurrenceFollowUpInclude = {
  occurrence: {
    select: {
      id: true,
      title: true,
      status: true,
      category: {select: {id: true, name: true}},
      region: {select: {id: true, name: true}},
    },
  },
} as const;

@Injectable()
export class OccurrenceFollowUpsService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: number) {
    return this.prisma.followUp.findMany({
      where: {
        userId,
        occurrenceId: {not: null},
        isActive: true,
        occurrence: {status: 'PENDING'},
      },
      orderBy: [{createdAt: 'desc'}, {id: 'desc'}],
      include: occurrenceFollowUpInclude,
    });
  }

  async follow(userId: number, occurrenceId: number) {
    const occurrence = await this.prisma.occurrence.findUnique({
      where: {id: occurrenceId},
    });
    if (!occurrence) throw new NotFoundException('Ocorrência não encontrada.');
    if (occurrence.status !== 'PENDING') {
      throw new ConflictException(
        'Somente ocorrências pendentes podem ser acompanhadas.',
      );
    }

    const existing = await this.prisma.followUp.findFirst({
      where: {userId, occurrenceId},
      include: occurrenceFollowUpInclude,
    });
    if (existing?.isActive) return existing;
    if (existing) {
      return this.prisma.followUp.update({
        where: {id: existing.id},
        data: {isActive: true},
        include: occurrenceFollowUpInclude,
      });
    }

    return this.prisma.followUp.create({
      data: {userId, occurrenceId, isActive: true},
      include: occurrenceFollowUpInclude,
    });
  }

  async cancel(userId: number, occurrenceId: number) {
    const followUp = await this.prisma.followUp.findFirst({
      where: {userId, occurrenceId},
      include: occurrenceFollowUpInclude,
    });
    if (!followUp) {
      throw new NotFoundException('Acompanhamento não encontrado.');
    }
    if (!followUp.isActive) return followUp;
    return this.prisma.followUp.update({
      where: {id: followUp.id},
      data: {isActive: false},
      include: occurrenceFollowUpInclude,
    });
  }
}
