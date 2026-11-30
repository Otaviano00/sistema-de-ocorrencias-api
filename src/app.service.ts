import {Injectable} from '@nestjs/common';

/**
 * Root application service providing the API availability message.
 *
 * **Structural invariant:**
 * - Stateless injectable service with no external dependencies.
 */
@Injectable()
export class AppService {
  /**
   * Returns a static greeting string confirming service health.
   *
   * @returns `'Hello World!'`.
   *
   * **Output assertion (postcondition):**
   * - Always returns `'Hello World!'` without side effects.
   */
  getHello(): string {
    return 'Hello World!';
  }
}
