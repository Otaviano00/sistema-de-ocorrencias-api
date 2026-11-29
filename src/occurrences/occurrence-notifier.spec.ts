import {describe, expect, it, vi} from 'vitest';
import {fromNotificationService} from './occurrence-notifier.js';

describe('fromNotificationService', () => {
  it('adapts completion notifications to the existing service', async () => {
    const notificationService = {
      sendNotification: vi.fn().mockResolvedValue(undefined),
    };
    const notifier = fromNotificationService(notificationService as never);

    await notifier.notifyCompletion(42, 'Buraco na via');

    expect(
      notificationService.sendNotification,
    ).toHaveBeenCalledExactlyOnceWith(
      42,
      'Ocorrência concluída',
      'A ocorrência "Buraco na via" foi concluída.',
    );
  });
});
