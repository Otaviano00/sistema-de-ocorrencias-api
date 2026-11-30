import {Module} from '@nestjs/common';
import {PrismaModule} from '../prisma/prisma.module.js';
import {UserService} from './user.service.js';

/**
 * Module responsible for user data lookup operations.
 *
 * Exports {@link UserService} for modules that need user profile or email
 * resolution (such as notifications).
 *
 * **Structural invariant:**
 * - Depends on `PrismaModule` to provide read-only access to the `users` table.
 */
@Module({
  imports: [PrismaModule],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
