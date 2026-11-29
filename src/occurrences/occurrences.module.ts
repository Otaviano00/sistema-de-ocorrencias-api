import {Module} from '@nestjs/common';
import {MonitoringsModule} from '../monitorings/monitorings.module.js';
import {OccurrenceRegistrationModule} from '../occurrence-registration/occurrence-registration.module.js';
import {PrismaModule} from '../prisma/prisma.module.js';
import {OccurrencesController} from './occurrences.controller.js';
import {OccurrencesService} from './occurrences.service.js';

@Module({
  imports: [PrismaModule, OccurrenceRegistrationModule, MonitoringsModule],
  controllers: [OccurrencesController],
  providers: [OccurrencesService],
})
export class OccurrencesModule {}
