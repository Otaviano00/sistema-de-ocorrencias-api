import {Module} from '@nestjs/common';
import {MonitoringsModule} from '../monitorings/monitorings.module.js';
import {OccurrenceRegistrationModule} from '../occurrence-registration/occurrence-registration.module.js';
import {PrismaModule} from '../prisma/prisma.module.js';
import {OccurrencesController} from './occurrences.controller.js';
import {OccurrencesService} from './occurrences.service.js';
import {StatisticsPdfController} from './statistics-pdf.controller.js';
import {StatisticsPdfService} from './statistics-pdf.service.js';

/**
 * Module responsible for occurrence lifecycle management (listing, lookup,
 * creation, moderation validation, and conclusion).
 *
 * Integrates `PrismaModule`, {@link OccurrenceRegistrationModule}, and
 * {@link MonitoringsModule}.
 *
 * **Structural invariant:**
 * - Every occurrence managed by this module transitions only along valid
 *   lifecycle states (`PENDING` -> validated -> `CONCLUDED`).
 */
@Module({
  imports: [PrismaModule, OccurrenceRegistrationModule, MonitoringsModule],
  controllers: [StatisticsPdfController, OccurrencesController],
  providers: [OccurrencesService, StatisticsPdfService],
})
export class OccurrencesModule {}
