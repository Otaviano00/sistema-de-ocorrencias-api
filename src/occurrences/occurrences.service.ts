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
   *   uploaded image's `originalname` (or `null`).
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
        },
      }),
    );
    await this.monitorings.notifyOnNewOccurrence(occurrence);
    return occurrence;
  }
}
