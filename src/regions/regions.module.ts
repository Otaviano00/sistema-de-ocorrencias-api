import {Module} from '@nestjs/common';
import {MapsModule} from '../maps/maps.module.js';
import {PrismaModule} from '../prisma/prisma.module.js';
import {RegionsController} from './regions.controller.js';
import {RegionsService} from './regions.service.js';

/**
 * Module responsible for managing supported geographic regions and verifying
 * coordinates.
 *
 * Integrates `PrismaModule` for region persistence and `MapsModule` for
 * location search and reverse geocoding, exporting {@link RegionsService} for
 * other modules (such as `OccurrencesModule` and
 * `OccurrenceRegistrationModule`).
 *
 * **Structural invariant:**
 * - Maintains consistency between persisted records in the `regions` table and
 *   queries to the map provider configured in `MapsModule`.
 */
@Module({
  imports: [PrismaModule, MapsModule],
  controllers: [RegionsController],
  providers: [RegionsService],
  exports: [RegionsService],
})
export class RegionsModule {}
