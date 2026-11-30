import type {NotificationService} from '../notification/notification.service.js';

/** Injection token for the optional {@link OccurrenceNotifier} adapter. */
export const OCCURRENCE_NOTIFIER = Symbol('OCCURRENCE_NOTIFIER');

/**
 * Port interface for notifying an occurrence author upon completion.
 *
 * **Structural invariant:**
 * - Implementations deliver completion notifications asynchronously without
 *   blocking occurrence state persistence.
 */
export interface OccurrenceNotifier {
  /**
   * Notifies the author that their occurrence has been concluded.
   *
   * @param userId Identifier of the occurrence author.
   * @param title Title of the concluded occurrence.
   */
  notifyCompletion(userId: number, title: string): Promise<void>;
}

/**
 * Adapts {@link NotificationService} to the {@link OccurrenceNotifier} port.
 *
 * @param service {@link NotificationService} instance.
 * @returns {@link OccurrenceNotifier} implementation delegating to `service`.
 *
 * **Input assertion (precondition):**
 * - `service != null`.
 *
 * **Output assertion (postcondition):**
 * - Returns an `OccurrenceNotifier` whose `notifyCompletion` invokes
 *   `service.sendNotification(userId, ...)`.
 */
export function fromNotificationService(
  service: NotificationService,
): OccurrenceNotifier {
  return {
    notifyCompletion(userId, title) {
      return service.sendNotification(
        userId,
        'Ocorrência concluída',
        `A ocorrência "${title}" foi concluída.`,
      );
    },
  };
}
