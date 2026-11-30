import {applyDecorators, SetMetadata, UseGuards} from '@nestjs/common';
import {AuthGuard} from '@nestjs/passport';
import {RolesGuard} from './guard/roles.guard.js';

/**
 * Composes JWT authentication and role-based authorization guards on a
 * controller or route handler.
 *
 * @param roles Optional list of roles allowed to access the route. When empty,
 * any authenticated user is permitted.
 * @returns Combined NestJS metadata and guard decorator.
 *
 * **Input assertion (precondition):**
 * - Each element of `roles` is `'CITIZEN'`, `'MODERATOR'`, or `'ADMIN'`.
 *
 * **Output assertion (postcondition):**
 * - Attaches `'roles'` metadata and enforces `AuthGuard('jwt')` followed by
 *   {@link RolesGuard} on the decorated target.
 */
export const Auth = (...roles: Array<'CITIZEN' | 'MODERATOR' | 'ADMIN'>) =>
  applyDecorators(
    SetMetadata('roles', roles),
    UseGuards(AuthGuard('jwt'), RolesGuard),
  );
