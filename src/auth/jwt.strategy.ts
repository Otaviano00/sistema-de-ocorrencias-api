import {Injectable} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {PassportStrategy} from '@nestjs/passport';
import {ExtractJwt, Strategy} from 'passport-jwt';

/**
 * Passport JWT strategy that extracts and validates Bearer tokens from incoming
 * HTTP requests.
 *
 * **Structural invariant:**
 * - Configured to extract tokens from the `Authorization: Bearer <token>`
 *   header using the application's `JWT_SECRET`.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  /**
   * Initializes the JWT Passport strategy.
   *
   * @param config {@link ConfigService} used to read `JWT_SECRET`.
   *
   * **Input assertion (precondition):**
   * - `config != null`.
   *
   * **Output assertion (postcondition):**
   * - Strategy is initialized with Bearer extraction and configured secret.
   */
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get<string>('JWT_SECRET') || 'jwt-secret',
    });
  }

  /**
   * Maps a verified JWT payload into the authenticated request user object.
   *
   * @param payload Decoded JWT claims containing subject `sub` and `role`.
   * @returns Normalized user identity `{id, role}` attached to `request.user`.
   *
   * **Input assertion (precondition):**
   * - `payload != null` with numeric `payload.sub` and string `payload.role`.
   *
   * **Output assertion (postcondition):**
   * - Returns `{id: payload.sub, role: payload.role}`.
   */
  validate(payload: {sub: number; role: string}) {
    return {id: payload.sub, role: payload.role};
  }
}
