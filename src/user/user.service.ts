import {Injectable} from '@nestjs/common';
import {PrismaService} from '../prisma/prisma.service.js';

/**
 * Service responsible for querying user records and contact details.
 *
 * **Structural invariant:**
 * - `this.prismaService` references a valid {@link PrismaService} instance
 *   connected to the `users` table.
 * - Every persisted user record has a positive integer `id` and a unique
 *   non-empty `email`.
 */
@Injectable()
export class UserService {
  /**
   * Initializes the user service.
   *
   * @param prismaService {@link PrismaService} instance injected by NestJS.
   *
   * **Input assertion (precondition):**
   * - `prismaService != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.prismaService === prismaService`.
   */
  constructor(private readonly prismaService: PrismaService) {}

  /**
   * Finds a user by unique identifier.
   *
   * @param id Numeric identifier of the user.
   * @returns Promise resolving to the user record, or `null` if not found.
   *
   * **Input assertion (precondition):**
   * - `id` is a positive integer (`Number.isInteger(id) && id > 0`).
   *
   * **Output assertion (postcondition):**
   * - Returns the matching user record if `u.id === id` exists, or `null`
   *   otherwise.
   * - The `users` table is unchanged.
   */
  async findUser(id: number) {
    return this.prismaService.user.findUnique({
      where: {id},
    });
  }

  /**
   * Looks up the email address of a user by identifier.
   *
   * @param id Numeric identifier of the user.
   * @returns Promise resolving to the user's email address.
   * @throws {Error} When no user exists with the given `id`.
   *
   * **Input assertion (precondition):**
   * - `id` is a positive integer (`Number.isInteger(id) && id > 0`).
   *
   * **Output assertion (postcondition):**
   * - If a user with `id` exists, returns their non-empty `email` string.
   * - If no user exists (`user === null`), throws `Error`.
   * - The `users` table is unchanged.
   */
  async lookupEmail(id: number) {
    const user = await this.prismaService.user.findUnique({
      where: {id: id},
      select: {email: true},
    });

    if (user === null) {
      throw new Error(`User with id ${id} not found`);
    }

    return user.email;
  }
}
