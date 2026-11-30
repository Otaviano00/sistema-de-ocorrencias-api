import {Module} from '@nestjs/common';
import {CategoriesModule} from '../categories/categories.module.js';
import {RegionsModule} from '../regions/regions.module.js';
import {OccurrenceRegistrationController} from './occurrence-registration.controller.js';
import {OccurrenceRegistrationService} from './occurrence-registration.service.js';

/**
 * Module responsible for preflight validation and preparation of new
 * occurrence registrations.
 *
 * Integrates {@link CategoriesModule} and {@link RegionsModule}, exporting
 * {@link OccurrenceRegistrationService} for use in {@link OccurrencesModule}.
 *
 * **Structural invariant:**
 * - No occurrence payload is marked ready for persistence unless both its
 *   category and geographic region are verified as active.
 */
@Module({
  imports: [CategoriesModule, RegionsModule],
  controllers: [OccurrenceRegistrationController],
  providers: [OccurrenceRegistrationService],
  exports: [OccurrenceRegistrationService],
})
export class OccurrenceRegistrationModule {}
