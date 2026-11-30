import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {NotificationService} from '../notification/notification.service.js';
import {PrismaService} from '../prisma/prisma.service.js';
import {CreateMonitoringDto} from './dto/create-monitoring.dto.js';

type NewOccurrence = {
  id: number;
  regionId: number;
  categoryId: number;
  description: string;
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
    select: {id: true, name: true, isActive: true},
  },
} as const;

@Injectable()
export class MonitoringsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
  ) {}

  async create(userId: number, dto: CreateMonitoringDto) {
    const regionId = dto.regionId;
    const categoryId = dto.categoryId;
    if (regionId === undefined && categoryId === undefined) {
      throw new BadRequestException(
        'Informe ao menos uma região ou categoria para monitorar.',
      );
    }

    if (regionId !== undefined) {
      const region = await this.prisma.region.findUnique({
        where: {id: regionId},
      });
      if (!region) throw new NotFoundException('Região não encontrada.');
      if (!region.isActive) {
        throw new BadRequestException('A região selecionada não está ativa.');
      }
    }
    if (categoryId !== undefined) {
      const category = await this.prisma.category.findUnique({
        where: {id: categoryId},
      });
      if (!category) throw new NotFoundException('Categoria não encontrada.');
      if (!category.isActive) {
        throw new BadRequestException(
          'A categoria selecionada não está ativa.',
        );
      }
    }

    const duplicate = await this.prisma.followUp.findFirst({
      where: {
        userId,
        occurrenceId: null,
        isActive: true,
        regionId: regionId ?? null,
        categoryId: categoryId ?? null,
      },
    });
    if (duplicate) {
      throw new ConflictException(
        'Monitoramento já configurado para estes critérios.',
      );
    }

    return this.prisma.followUp.create({
      data: {
        userId,
        regionId: regionId ?? null,
        categoryId: categoryId ?? null,
        occurrenceId: null,
        isActive: true,
      },
      include: monitoringInclude,
    });
  }

  async notifyOnNewOccurrence(occurrence: NewOccurrence) {
    const monitorings = await this.prisma.followUp.findMany({
      where: {
        isActive: true,
        occurrenceId: null,
        AND: [
          {OR: [{regionId: occurrence.regionId}, {regionId: null}]},
          {OR: [{categoryId: occurrence.categoryId}, {categoryId: null}]},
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

    const userIds = new Set(
      monitorings
        .filter(
          monitoring =>
            monitoring.isActive &&
            monitoring.occurrenceId === null &&
            (monitoring.regionId === null ||
              monitoring.regionId === occurrence.regionId) &&
            (monitoring.categoryId === null ||
              monitoring.categoryId === occurrence.categoryId),
        )
        .map(({userId}) => userId),
    );

    await Promise.all(
      [...userIds].map(userId =>
        this.notificationService.sendNotification(
          userId,
          'Nova ocorrência monitorada',
          `Uma nova ocorrência foi registrada nos seus monitoramentos: ${occurrence.description} (ocorrência #${occurrence.id}).`,
        ),
      ),
    );
  }

  findAllByUser(userId: number) {
    return this.prisma.followUp.findMany({
      where: {userId, occurrenceId: null, isActive: true},
      orderBy: [{createdAt: 'desc'}, {id: 'desc'}],
      include: monitoringInclude,
    });
  }

  async cancel(userId: number, id: number) {
    const monitoring = await this.findOneByUser(userId, id);
    if (!monitoring.isActive) return monitoring;
    return this.prisma.followUp.update({
      where: {id: monitoring.id},
      data: {isActive: false},
    });
  }

  async findOneByUser(userId: number, id: number) {
    const monitoring = await this.prisma.followUp.findFirst({
      where: {id, occurrenceId: null},
      include: monitoringInclude,
    });
    if (!monitoring)
      throw new NotFoundException('Monitoramento não encontrado.');
    if (monitoring.userId !== userId) {
      throw new ForbiddenException(
        'Você não tem permissão para acessar este monitoramento.',
      );
    }
    return monitoring;
  }
}
