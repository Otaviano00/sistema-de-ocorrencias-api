import {CanActivate, ExecutionContext, Injectable} from '@nestjs/common';
import {Reflector} from '@nestjs/core';

/**
 * Authorization guard that checks whether the authenticated user holds one of
 * the roles required by the route metadata.
 *
 * **Structural invariant:**
 * - `this.reflector` references a valid {@link Reflector} instance.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  /**
   * Initializes the guard with metadata reflection support.
   *
   * @param reflector NestJS {@link Reflector} instance.
   *
   * **Input assertion (precondition):**
   * - `reflector != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.reflector === reflector`.
   */
  constructor(private readonly reflector: Reflector) {}

  /**
   * Evaluates whether the current HTTP request satisfies the required roles.
   *
   * @param ctx NestJS execution context for the current request.
   * @returns `true` if no roles are restricted or `user.role` is included in
   * the allowed roles; `false` otherwise.
   *
   * **Input assertion (precondition):**
   * - `ctx != null` and, when roles are configured, `request.user.role` is
   *   populated by `JwtStrategy`.
   *
   * **Output assertion (postcondition):**
   * - Returns `true` iff `roles` is empty/undefined or `roles.includes(user.role)`.
   */
  canActivate(ctx: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<string[]>('roles', [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!roles?.length) return true;
    const {user} = ctx.switchToHttp().getRequest();
    return roles.includes(user.role);
  }
}
