import {Module} from '@nestjs/common';
import {CategoriesModule} from '../categories/categories.module.js';
import {RegionsModule} from '../regions/regions.module.js';
import {OccurrenceRegistrationController} from './occurrence-registration.controller.js';
import {OccurrenceRegistrationService} from './occurrence-registration.service.js';

@Module({
  imports: [CategoriesModule, RegionsModule],
  controllers: [OccurrenceRegistrationController],
  providers: [OccurrenceRegistrationService],
  exports: [OccurrenceRegistrationService],
})
export class OccurrenceRegistrationModule {}
