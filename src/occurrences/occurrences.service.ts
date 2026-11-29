import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {MonitoringsService} from '../monitorings/monitorings.service.js';
import {CreateOccurrenceDto} from '../occurrence-registration/dto/create-occurrence.dto.js';
import {OccurrenceRegistrationService} from '../occurrence-registration/occurrence-registration.service.js';
import {PrismaService} from '../prisma/prisma.service.js';
import {
  OCCURRENCE_NOTIFIER,
  type OccurrenceNotifier,
} from './occurrence-notifier.js';

@Injectable()
export class OccurrencesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly registration: OccurrenceRegistrationService,
    private readonly monitorings: MonitoringsService,
    @Optional()
    @Inject(OCCURRENCE_NOTIFIER)
    private readonly notifier?: OccurrenceNotifier,
  ) {}

  findAll() {
    return this.prisma.occurrence.findMany({
      select: {id: true, latitude: true, longitude: true, status: true},
    });
  }

  async findById(id: number) {
    const occurrence = await this.prisma.occurrence.findUnique({
      where: {id},
      select: {
        id: true,
        title: true,
        description: true,
        validated: true,
        category: {select: {name: true}},
        region: {select: {name: true}},
        latitude: true,
        longitude: true,
        status: true,
        cover: true,
      },
    });
    if (!occurrence) throw new NotFoundException('Ocorrência não encontrada');
    return {
      id: occurrence.id,
      title: occurrence.title,
      description: occurrence.description,
      validated: occurrence.validated,
      category: occurrence.category.name,
      region: occurrence.region.name,
      latitude: occurrence.latitude,
      longitude: occurrence.longitude,
      status: occurrence.status,
      cover: occurrence.cover,
    };
  }

  async validate(id: number) {
    const occurrence = await this.prisma.occurrence.findUnique({where: {id}});
    if (!occurrence) throw new NotFoundException('Ocorrência não encontrada.');
    if (occurrence.status === 'CONCLUDED') {
      throw new ConflictException(
        'Não é possível validar uma ocorrência concluída.',
      );
    }
    if (occurrence.validated) return occurrence;
    return this.prisma.occurrence.update({
      where: {id},
      data: {validated: true},
    });
  }

  async conclude(id: number) {
    const concludedAt = new Date();
    const result = await this.prisma.occurrence.updateMany({
      where: {id, status: 'PENDING', validated: true},
      data: {status: 'CONCLUDED', concludedAt},
    });

    if (result.count === 0) {
      const occurrence = await this.prisma.occurrence.findUnique({where: {id}});
      if (!occurrence)
        throw new NotFoundException('Ocorrência não encontrada.');
      if (occurrence.status === 'CONCLUDED') {
        throw new ConflictException('A ocorrência já está concluída.');
      }
      throw new ConflictException(
        'Somente ocorrências validadas podem ser concluídas.',
      );
    }

    const occurrence = await this.prisma.occurrence.findUnique({where: {id}});
    if (!occurrence) throw new NotFoundException('Ocorrência não encontrada.');
    if (this.notifier) {
      void this.notifier
        .notifyCompletion(occurrence.createdBy, occurrence.title)
        .catch(() => undefined);
    }
    return occurrence;
  }

  async create(dto: CreateOccurrenceDto, authorId: number) {
    const prepared = await this.registration.prepareOccurrence(dto);
    const occurrence = await this.prisma.$transaction(transaction =>
      transaction.occurrence.create({
        data: {
          title: prepared.title,
          description: prepared.description,
          status: 'PENDING',
          createdBy: authorId,
          categoryId: prepared.categoryId,
          regionId: prepared.regionId,
          latitude: prepared.latitude,
          longitude: prepared.longitude,
          cover: prepared.image?.originalname ?? null,
        },
      }),
    );
    await this.monitorings.notifyOnNewOccurrence(occurrence);
    return occurrence;
  }
}
