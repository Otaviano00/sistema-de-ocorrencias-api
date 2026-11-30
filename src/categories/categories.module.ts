import {Module} from '@nestjs/common';
import {PrismaModule} from '../prisma/prisma.module.js';
import {CategoriesController} from './categories.controller.js';
import {CategoriesService} from './categories.service.js';

/**
 * Module responsible for managing occurrence categories.
 *
 * Encapsulates the HTTP controller, business logic service, and validation DTO,
 * exporting {@link CategoriesService} for use in other modules (such as
 * occurrence registration and filtering).
 *
 * **Structural invariant:**
 * - Depends on `PrismaModule` for persistence and guarantees that all category
 *   operations preserve `id > 0`, a normalized `name`, and a boolean `isActive`
 *   in the database.
 */
@Module({
  imports: [PrismaModule],
  controllers: [CategoriesController],
  providers: [CategoriesService],
  exports: [CategoriesService],
})
export class CategoriesModule {}
