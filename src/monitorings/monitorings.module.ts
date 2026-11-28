import {Module} from '@nestjs/common';
import {PrismaModule} from '../prisma/prisma.module.js';
import {MonitoringsController} from './monitorings.controller.js';
import {MonitoringsService} from './monitorings.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [MonitoringsController],
  providers: [MonitoringsService],
  exports: [MonitoringsService],
})
export class MonitoringsModule {}
