import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {PrismaService} from '../prisma/prisma.service.js';
import {CategoryNameDto, UpdateCategoryDto} from './dto/category-name.dto.js';

/**
 * Service responsible for querying, creating, and updating occurrence
 * categories in the database.
 *
 * **Structural invariant:**
 * - `this.prisma` references a valid {@link PrismaService} instance connected
 *   to the `categories` table.
 * - Every persisted record in `categories` has a positive integer `id`, a
 *   non-empty trimmed `name` (`name === name.trim()`), and a boolean
 *   `isActive` flag.
 */
@Injectable()
export class CategoriesService {
  /**
   * Initializes the service with the persistence client.
   *
   * @param prisma {@link PrismaService} instance injected by NestJS.
   *
   * **Input assertion (precondition):**
   * - `prisma != null` and `prisma.category` is available.
   *
   * **Output assertion (postcondition):**
   * - `this.prisma === prisma` and the service is ready for use.
   */
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Lists all registered categories, whether active or inactive.
   *
   * @returns Promise resolving to the complete list of categories ordered
   * alphabetically by `name` in ascending order.
   *
   * **Input assertion (precondition):**
   * - No specific precondition beyond the service structural invariants.
   *
   * **Output assertion (postcondition):**
   * - Returns an array containing all records from `categories`, sorted in
   *   ascending order by `name` (`r[i].name <= r[i+1].name`).
   * - The state of the `categories` table is unchanged.
   */
  findAll() {
    return this.prisma.category.findMany({orderBy: {name: 'asc'}});
  }

  /**
   * Lists only active categories available for occurrence registration.
   *
   * @returns Promise resolving to categories whose `isActive` field is `true`,
   * ordered alphabetically by `name`.
   *
   * **Input assertion (precondition):**
   * - No specific precondition beyond the service structural invariants.
   *
   * **Output assertion (postcondition):**
   * - For every element `c` in the returned array, `c.isActive === true`.
   * - Elements are sorted in ascending order by `name`.
   * - The state of the `categories` table is unchanged.
   */
  findAllActive() {
    return this.prisma.category.findMany({
      where: {isActive: true},
      orderBy: {name: 'asc'},
    });
  }

  /**
   * Finds a category by its unique identifier.
   *
   * @param id Numeric identifier of the category.
   * @returns Promise resolving to the matching category, or `null` if no
   * record exists with the given `id`.
   *
   * **Input assertion (precondition):**
   * - `id` is a positive integer (`Number.isInteger(id) && id > 0`).
   *
   * **Output assertion (postcondition):**
   * - If a record with `c.id === id` exists in `categories`, returns that
   *   record; otherwise returns `null`.
   * - The state of the `categories` table is unchanged.
   */
  findActiveById(id: number) {
    return this.prisma.category.findUnique({where: {id}});
  }

  /**
   * Creates a new active category with a normalized name.
   *
   * @param dto Object containing the name of the category to create.
   * @returns Promise resolving to the newly created category record.
   *
   * **Input assertion (precondition):**
   * - `dto != null` and `dto.name` is a `string` such that
   *   `1 <= dto.name.trim().length <= 100`.
   *
   * **Output assertion (postcondition):**
   * - A new record `c` is persisted in `categories` with
   *   `c.name === dto.name.trim()`, `c.isActive === true`, and `c.id > 0`.
   * - The total number of records in `categories` increases by 1.
   * - Returns the created record `c`.
   */
  create(dto: CategoryNameDto) {
    return this.prisma.category.create({
      data: {name: dto.name.trim(), isActive: true},
    });
  }

  /**
   * Updates the name and/or active state of an existing category.
   *
   * @param id Numeric identifier of the category to update.
   * @param dto Object containing an optional name and active state.
   * @returns Promise resolving to the updated category record.
   * @throws {BadRequestException} When neither field is provided.
   * @throws {NotFoundException} When no category exists with the given `id`
   * (Prisma error code `P2025`).
   *
   * **Input assertion (precondition):**
   * - `id` is a positive integer (`Number.isInteger(id) && id > 0`).
   * - At least one of `dto.name` or `dto.isActive` is provided.
   *
   * **Output assertion (postcondition):**
   * - The provided fields are updated and the updated record is returned.
   * - If no record exists with `id` (`P2025`): throws `NotFoundException`.
   * - On any other persistence failure: rethrows the original error.
   */
  async update(id: number, dto: UpdateCategoryDto) {
    if (dto.name === undefined && dto.isActive === undefined) {
      throw new BadRequestException('Informe o nome ou o estado da categoria.');
    }
    try {
      return await this.prisma.category.update({
        where: {id},
        data: {
          ...(dto.name !== undefined ? {name: dto.name.trim()} : {}),
          ...(dto.isActive !== undefined ? {isActive: dto.isActive} : {}),
        },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Categoria não encontrada.');
      }
      throw error;
    }
  }
}
