import type {NotificationService} from '../notification/notification.service.js';

export const OCCURRENCE_NOTIFIER = Symbol('OCCURRENCE_NOTIFIER');

export interface OccurrenceNotifier {
  notifyCompletion(userId: number, title: string): Promise<void>;
}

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
