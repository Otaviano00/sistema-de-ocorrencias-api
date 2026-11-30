import {Module} from '@nestjs/common';
import {NotificationModule} from '../notification/notification.module.js';
import {PrismaModule} from '../prisma/prisma.module.js';
import {MonitoringsController} from './monitorings.controller.js';
import {MonitoringsService} from './monitorings.service.js';

/**
 * Module responsible for user monitoring subscriptions by region and/or
 * category.
 *
 * Integrates `PrismaModule` for `FollowUp` persistence and
 * {@link NotificationModule} for dispatching alerts when matching occurrences
 * are created, exporting {@link MonitoringsService}.
 *
 * **Structural invariant:**
 * - Every monitoring record persisted through this module has
 *   `occurrenceId === null` and at least one of `regionId` or `categoryId`
 *   non-null.
 */
@Module({
  imports: [PrismaModule, NotificationModule],
  controllers: [MonitoringsController],
  providers: [MonitoringsService],
  exports: [MonitoringsService],
})
export class MonitoringsModule {}
