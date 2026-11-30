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

/**
 * Service responsible for managing user monitoring subscriptions and notifying
 * subscribers when matching occurrences are registered.
 *
 * **Structural invariant:**
 * - `this.prisma` references a valid {@link PrismaService} instance.
 * - `this.notificationService` references a valid {@link NotificationService}
 *   instance.
 * - Every monitoring record in `followUp` managed by this service has
 *   `occurrenceId === null` and at least one non-null criterion (`regionId` or
 *   `categoryId`).
 */
@Injectable()
export class MonitoringsService {
  /**
   * Initializes the monitorings service.
   *
   * @param prisma {@link PrismaService} instance.
   * @param notificationService {@link NotificationService} instance.
   *
   * **Input assertion (precondition):**
   * - `prisma != null` and `notificationService != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.prisma === prisma` and `this.notificationService === notificationService`.
   */
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * Creates an active monitoring subscription for a user.
   *
   * @param userId Identifier of the subscribing user.
   * @param dto Monitoring criteria (`regionId` and/or `categoryId`).
   * @returns Promise resolving to the created monitoring with `region` and
   * `category` details.
   * @throws {BadRequestException} When neither criterion is provided or a
   * referenced region/category is inactive.
   * @throws {NotFoundException} When a referenced region or category does not
   * exist.
   * @throws {ConflictException} When an active monitoring with the exact same
   * criteria already exists for `userId`.
   *
   * **Input assertion (precondition):**
   * - `userId` is a positive integer (`Number.isInteger(userId) && userId > 0`).
   * - `dto != null` with at least one of `dto.regionId` or `dto.categoryId`
   *   defined.
   *
   * **Output assertion (postcondition):**
   * - If `regionId` or `categoryId` is missing/invalid/inactive or duplicated,
   *   throws the corresponding HTTP exception without modifying `followUp`.
   * - Otherwise persists and returns a new `followUp` record with
   *   `userId`, `occurrenceId: null`, `isActive: true`, and the specified
   *   criteria.
   */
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

  /**
   * Notifies all distinct users whose active monitorings match a newly
   * created occurrence.
   *
   * @param occurrence Newly registered occurrence metadata (`id`, `regionId`,
   * `categoryId`, `description`).
   * @returns Promise that resolves once all matching user notifications have
   * been dispatched.
   *
   * **Input assertion (precondition):**
   * - `occurrence != null` with valid `id`, `regionId`, `categoryId`, and
   *   `description`.
   *
   * **Output assertion (postcondition):**
   * - Queries active monitorings (`isActive === true`, `occurrenceId === null`)
   *   matching `occurrence.regionId` (or `regionId === null`) and
   *   `occurrence.categoryId` (or `categoryId === null`).
   * - Sends at most one notification per distinct matching `userId` via
   *   `notificationService.sendNotification`.
   * - The `followUp` table is unchanged.
   */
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

  /**
   * Lists all active monitorings belonging to a user, ordered newest first.
   *
   * @param userId Identifier of the owning user.
   * @returns Promise resolving to the user's active monitorings.
   *
   * **Input assertion (precondition):**
   * - `userId` is a positive integer (`Number.isInteger(userId) && userId > 0`).
   *
   * **Output assertion (postcondition):**
   * - Every returned record satisfies `m.userId === userId`,
   *   `m.occurrenceId === null`, and `m.isActive === true`, ordered by
   *   `createdAt DESC, id DESC`.
   * - The `followUp` table is unchanged.
   */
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

  /**
   * Retrieves a specific monitoring belonging to a user.
   *
   * @param userId Identifier of the requesting user.
   * @param id Numeric identifier of the monitoring.
   * @returns Promise resolving to the monitoring record.
   * @throws {NotFoundException} When no monitoring exists with `id`.
   * @throws {ForbiddenException} When the monitoring belongs to a different
   * user.
   *
   * **Input assertion (precondition):**
   * - `userId` and `id` are positive integers.
   *
   * **Output assertion (postcondition):**
   * - If found and `monitoring.userId === userId`, returns `monitoring`.
   * - If not found, throws `NotFoundException`.
   * - If owned by another user, throws `ForbiddenException`.
   * - The `followUp` table is unchanged.
   */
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
