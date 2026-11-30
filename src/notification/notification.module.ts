import {Module} from '@nestjs/common';
import {NotificationService} from './notification.service.js';
import {UserModule} from '../user/user.module.js';
import {EmailModule} from '../email/email.module.js';

/**
 * Module responsible for dispatching user notifications.
 *
 * Combines {@link UserModule} for recipient email lookup and
 * {@link EmailModule} for email delivery, exporting {@link NotificationService}.
 *
 * **Structural invariant:**
 * - Provides {@link NotificationService} with valid {@link UserService} and
 *   {@link EmailService} dependencies.
 */
@Module({
  imports: [UserModule, EmailModule],
  providers: [NotificationService],
  exports: [NotificationService],
})
export class NotificationModule {}
