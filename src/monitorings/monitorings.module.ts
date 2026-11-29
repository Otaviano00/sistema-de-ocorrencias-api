import {Module} from '@nestjs/common';
import {NotificationModule} from '../notification/notification.module.js';
import {PrismaModule} from '../prisma/prisma.module.js';
import {MonitoringsController} from './monitorings.controller.js';
import {MonitoringsService} from './monitorings.service.js';

@Module({
  imports: [PrismaModule, NotificationModule],
  controllers: [MonitoringsController],
  providers: [MonitoringsService],
  exports: [MonitoringsService],
})
export class MonitoringsModule {}
