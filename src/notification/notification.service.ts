import {Injectable} from '@nestjs/common';
import {UserService} from '../user/user.service.js';
import {EmailService} from '../email/email.service.js';

/**
 * Service responsible for sending notifications to users via email.
 *
 * **Structural invariant:**
 * - `this.userService` references a valid {@link UserService} instance.
 * - `this.emailService` references a valid {@link EmailService} instance.
 */
@Injectable()
export class NotificationService {
  /**
   * Initializes the notification service.
   *
   * @param userService Service used to resolve user email addresses.
   * @param emailService Service used to dispatch emails.
   *
   * **Input assertion (precondition):**
   * - `userService != null` and `emailService != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.userService === userService` and `this.emailService === emailService`.
   */
  constructor(
    private readonly userService: UserService,
    private readonly emailService: EmailService,
  ) {}

  /**
   * Resolves a user's email address and sends them a notification message.
   *
   * @param id Numeric identifier of the target user.
   * @param subject Notification email subject.
   * @param message HTML or text body of the notification.
   * @returns Promise that resolves once the email has been dispatched.
   * @throws {Error} When no user exists with `id` or email delivery fails.
   *
   * **Input assertion (precondition):**
   * - `id` is a positive integer (`Number.isInteger(id) && id > 0`).
   * - `subject` and `message` are non-empty strings.
   *
   * **Output assertion (postcondition):**
   * - Looks up the user's email via `userService.lookupEmail(id)` and sends
   *   the email via `emailService.sendEmail(email, subject, message)`.
   * - If `userService.lookupEmail(id)` or `emailService.sendEmail` rejects,
   *   propagates the error.
   */
  async sendNotification(id: number, subject: string, message: string) {
    console.log(`Sending notification to user with ID: ${id}`);

    const email = await this.userService.lookupEmail(id);
    await this.emailService.sendEmail(email, subject, message);

    console.log(`Notification sent to user with ID: ${id}`);
  }
}
