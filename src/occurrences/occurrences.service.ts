import {
  BadRequestException,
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
import {OccurrenceStatisticsQueryDto} from './dto/occurrence-statistics-query.dto.js';
import {
  OCCURRENCE_NOTIFIER,
  type OccurrenceNotifier,
} from './occurrence-notifier.js';

/**
 * Service responsible for managing occurrence queries, creation, validation,
 * and conclusion.
 *
 * **Structural invariant:**
 * - `this.prisma`, `this.registration`, and `this.monitorings` reference valid
 *   service instances.
 * - `CONCLUDED` occurrences are terminal: they cannot be re-validated or
 *   concluded again, and only `validated === true` occurrences in `PENDING`
 *   status can transition to `CONCLUDED`.
 */
@Injectable()
export class OccurrencesService {
  /**
   * Initializes the occurrences service.
   *
   * @param prisma {@link PrismaService} instance.
   * @param registration {@link OccurrenceRegistrationService} for preflight
   * preparation and validation.
   * @param monitorings {@link MonitoringsService} for subscriber notifications.
   * @param notifier Optional {@link OccurrenceNotifier} for completion alerts.
   *
   * **Input assertion (precondition):**
   * - `prisma != null`, `registration != null`, and `monitorings != null`.
   *
   * **Output assertion (postcondition):**
   * - All required dependencies are bound on `this`.
   */
  constructor(
    private readonly prisma: PrismaService,
    private readonly registration: OccurrenceRegistrationService,
    private readonly monitorings: MonitoringsService,
    @Optional()
    @Inject(OCCURRENCE_NOTIFIER)
    private readonly notifier?: OccurrenceNotifier,
  ) {}

  /**
   * Lists summary map coordinates and statuses of all occurrences.
   *
   * @returns Promise resolving to `{id, latitude, longitude, status}` items.
   *
   * **Input assertion (precondition):**
   * - No specific precondition beyond service structural invariants.
   *
   * **Output assertion (postcondition):**
   * - Returns all occurrences projected to `{id, latitude, longitude, status}`.
   * - The `occurrences` table is unchanged.
   */
  findAll() {
    return this.prisma.occurrence.findMany({
      select: {id: true, latitude: true, longitude: true, status: true},
    });
  }

  async getStatistics(query: OccurrenceStatisticsQueryDto) {
    const from = query.from
      ? new Date(`${query.from}T00:00:00.000Z`)
      : undefined;
    const to = query.to ? new Date(`${query.to}T00:00:00.000Z`) : undefined;
    if (from && to && from > to) {
      throw new BadRequestException(
        'A data inicial deve ser anterior ou igual à data final.',
      );
    }

    const toExclusive = to ? new Date(to) : undefined;
    toExclusive?.setUTCDate(toExclusive.getUTCDate() + 1);
    const occurrences = await this.prisma.occurrence.findMany({
      where: {
        ...(from || toExclusive
          ? {
              createdAt: {
                ...(from ? {gte: from} : {}),
                ...(toExclusive ? {lt: toExclusive} : {}),
              },
            }
          : {}),
        ...(query.regionId ? {regionId: query.regionId} : {}),
        ...(query.status ? {status: query.status} : {}),
      },
      select: {
        createdAt: true,
        status: true,
        category: {select: {id: true, name: true}},
        region: {select: {id: true, name: true}},
      },
      orderBy: {createdAt: 'asc'},
    });

    const categories = new Map<
      number,
      {id: number; name: string; total: number}
    >();
    const regions = new Map<
      number,
      {
        id: number;
        name: string;
        total: number;
        pending: number;
        concluded: number;
      }
    >();
    const evolution = new Map<
      string,
      {period: string; total: number; pending: number; concluded: number}
    >();
    let pending = 0;
    let concluded = 0;

    for (const occurrence of occurrences) {
      if (occurrence.status === 'PENDING') pending++;
      else concluded++;

      const category = categories.get(occurrence.category.id) ?? {
        id: occurrence.category.id,
        name: occurrence.category.name,
        total: 0,
      };
      category.total++;
      categories.set(category.id, category);

      const region = regions.get(occurrence.region.id) ?? {
        id: occurrence.region.id,
        name: occurrence.region.name,
        total: 0,
        pending: 0,
        concluded: 0,
      };
      region.total++;
      if (occurrence.status === 'PENDING') region.pending++;
      else region.concluded++;
      regions.set(region.id, region);

      const date = occurrence.createdAt;
      const period = `${date.getUTCFullYear()}-${String(
        date.getUTCMonth() + 1,
      ).padStart(2, '0')}`;
      const month = evolution.get(period) ?? {
        period,
        total: 0,
        pending: 0,
        concluded: 0,
      };
      month.total++;
      if (occurrence.status === 'PENDING') month.pending++;
      else month.concluded++;
      evolution.set(period, month);
    }

    const total = occurrences.length;
    return {
      summary: {
        total,
        pending,
        concluded,
        completionRate: total === 0 ? 0 : (concluded / total) * 100,
      },
      evolution: [...evolution.values()],
      categories: [...categories.values()].sort(
        (left, right) =>
          right.total - left.total || left.name.localeCompare(right.name),
      ),
      regions: [...regions.values()].sort(
        (left, right) =>
          right.total - left.total || left.name.localeCompare(right.name),
      ),
    };
  }

  /**
   * Retrieves detailed information for a single occurrence by identifier.
   *
   * @param id Numeric identifier of the occurrence.
   * @returns Promise resolving to the flattened occurrence detail object.
   * @throws {NotFoundException} When no occurrence exists with `id`.
   *
   * **Input assertion (precondition):**
   * - `id` is a positive integer (`Number.isInteger(id) && id > 0`).
   *
   * **Output assertion (postcondition):**
   * - If found, returns the occurrence with `category` and `region` resolved
   *   to their string names.
   * - If not found, throws `NotFoundException`.
   * - The `occurrences` table is unchanged.
   */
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

  /**
   * Retrieves the stored image bytes of an occurrence.
   *
   * @param id Numeric identifier of the occurrence.
   * @returns Promise resolving to the image bytes and MIME type.
   * @throws {NotFoundException} When the occurrence has no stored image.
   *
   * **Input assertion (precondition):**
   * - `id` is a positive integer.
   *
   * **Output assertion (postcondition):**
   * - Returns `{data, mimeType}` from `occurrence_images` or throws
   *   `NotFoundException`; no table is changed.
   */
  async findCover(id: number) {
    const image = await this.prisma.occurrenceImage.findUnique({
      where: {occurrenceId: id},
      select: {data: true, mimeType: true},
    });
    if (!image)
      throw new NotFoundException('Imagem da ocorrência não encontrada');
    return image;
  }

  /**
   * Marks a pending occurrence as validated by a moderator.
   *
   * @param id Numeric identifier of the occurrence.
   * @returns Promise resolving to the validated occurrence record.
   * @throws {NotFoundException} When no occurrence exists with `id`.
   * @throws {ConflictException} When the occurrence is already `CONCLUDED`.
   *
   * **Input assertion (precondition):**
   * - `id` is a positive integer (`Number.isInteger(id) && id > 0`).
   *
   * **Output assertion (postcondition):**
   * - If not found, throws `NotFoundException`.
   * - If `status === 'CONCLUDED'`, throws `ConflictException` without
   *   modifying the record.
   * - If already `validated === true`, returns it idempotently without
   *   updating.
   * - Otherwise sets `validated = true` and returns the updated occurrence.
   */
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

  /**
   * Transitions a validated `PENDING` occurrence to `CONCLUDED` and optionally
   * notifies its author.
   *
   * @param id Numeric identifier of the occurrence.
   * @returns Promise resolving to the concluded occurrence record.
   * @throws {NotFoundException} When no occurrence exists with `id`.
   * @throws {ConflictException} When the occurrence is already `CONCLUDED` or
   * has not been validated yet.
   *
   * **Input assertion (precondition):**
   * - `id` is a positive integer (`Number.isInteger(id) && id > 0`).
   *
   * **Output assertion (postcondition):**
   * - Atomically updates the record iff `status === 'PENDING'` and
   *   `validated === true`, setting `status = 'CONCLUDED'` and `concludedAt`.
   * - If not found, throws `NotFoundException`; if already `CONCLUDED` or
   *   unvalidated, throws `ConflictException` without modifying the record.
   * - When `this.notifier` is provided, triggers `notifyCompletion` in
   *   fire-and-forget mode so notification errors do not fail the conclusion.
   */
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

  /**
   * Registers a new `PENDING` occurrence after preflight preparation and
   * notifies matching monitoring subscribers.
   *
   * @param dto Occurrence creation payload.
   * @param authorId Identifier of the authenticated author user.
   * @returns Promise resolving to the persisted occurrence record.
   *
   * **Input assertion (precondition):**
   * - `dto != null` and `authorId` is a positive integer.
   *
   * **Output assertion (postcondition):**
   * - Validates and prepares `dto` via `registration.prepareOccurrence(dto)`.
   * - Persists a new occurrence inside a Prisma transaction with
   *   `status: 'PENDING'`, `createdBy: authorId`, and `cover` set to the
   *   uploaded image's `originalname` (or `null`). When an image is present,
   *   its bytes and MIME type are stored atomically in `occurrence_images`.
   * - Dispatches matching monitoring notifications via
   *   `monitorings.notifyOnNewOccurrence(occurrence)` and returns `occurrence`.
   */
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
          ...(prepared.image && {
            image: {
              create: {
                data: prepared.image.buffer as Uint8Array<ArrayBuffer>,
                mimeType: prepared.image.mimetype,
              },
            },
          }),
        },
      }),
    );
    await this.monitorings.notifyOnNewOccurrence(occurrence);
    return occurrence;
  }
}
