import {Module} from '@nestjs/common';
import {PrismaModule} from '../prisma/prisma.module.js';
import {OccurrenceFollowUpsController} from './occurrence-follow-ups.controller.js';
import {OccurrenceFollowUpsService} from './occurrence-follow-ups.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [OccurrenceFollowUpsController],
  providers: [OccurrenceFollowUpsService],
  exports: [OccurrenceFollowUpsService],
})
export class OccurrenceFollowUpsModule {}
