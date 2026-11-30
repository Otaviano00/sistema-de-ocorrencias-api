import {Module} from '@nestjs/common';
import {PrismaService} from './prisma.service.js';

/**
 * Infrastructure module that provides and exports {@link PrismaService} for
 * PostgreSQL persistence across the application.
 *
 * **Structural invariant:**
 * - Exposes a singleton {@link PrismaService} managed by the NestJS DI
 *   container.
 */
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
