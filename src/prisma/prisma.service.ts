import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import {PrismaPg} from '@prisma/adapter-pg';
import {PrismaClient} from '../generated/prisma/client.js';
import 'dotenv-expand/config';
import {createPrismaPgConfig} from './prisma-pg.config.js';

/**
 * Database client service wrapping Prisma 7 with the PostgreSQL adapter
 * (`@prisma/adapter-pg`).
 *
 * **Structural invariant:**
 * - Initialized with a `PrismaPg` connection pool configured from
 *   `DATABASE_URL`.
 * - Connects automatically on module initialization (`onModuleInit`) and
 *   disconnects cleanly on shutdown (`onModuleDestroy`).
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private logger = new Logger(PrismaService.name);

  /**
   * Constructs the Prisma client using `DATABASE_URL` from the environment.
   *
   * **Input assertion (precondition):**
   * - `process.env['DATABASE_URL']` is defined and valid.
   *
   * **Output assertion (postcondition):**
   * - `PrismaClient` is initialized with the `PrismaPg` adapter.
   */
  constructor() {
    const adapter = new PrismaPg(
      createPrismaPgConfig(process.env['DATABASE_URL']!),
    );

    super({adapter});
  }

  /**
   * Opens the database connection when the NestJS module initializes.
   *
   * **Output assertion (postcondition):**
   * - `$connect()` has completed and the client is ready to execute queries.
   */
  async onModuleInit() {
    await this.$connect();
  }

  /**
   * Closes the database connection when the NestJS application shuts down.
   *
   * **Output assertion (postcondition):**
   * - `$disconnect()` has completed and pooled connections are released.
   */
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
