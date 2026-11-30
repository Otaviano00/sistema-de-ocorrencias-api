import {Module} from '@nestjs/common';
import {ConfigModule} from '@nestjs/config';
import {HttpClientModule} from '@nestjs/http-client';
import {AppController} from './app.controller.js';
import {AppService} from './app.service.js';
import {AuthModule} from './auth/auth.module.js';
import {CategoriesModule} from './categories/categories.module.js';
import {MonitoringsModule} from './monitorings/monitorings.module.js';
import {OccurrenceFollowUpsModule} from './occurrence-follow-ups/occurrence-follow-ups.module.js';
import {OccurrenceRegistrationModule} from './occurrence-registration/occurrence-registration.module.js';
import {OccurrencesModule} from './occurrences/occurrences.module.js';
import {PrismaModule} from './prisma/prisma.module.js';
import {RegionsModule} from './regions/regions.module.js';

/**
 * Root application module assembling global configuration, HTTP client
 * defaults, database persistence, and all domain feature modules.
 *
 * **Structural invariant:**
 * - `ConfigModule` is registered globally and all domain modules
 *   (`AuthModule`, `CategoriesModule`, `RegionsModule`, `MonitoringsModule`,
 *   `OccurrencesModule`, `OccurrenceRegistrationModule`) share `PrismaModule`.
 */
@Module({
  imports: [
    PrismaModule,
    ConfigModule.forRoot({isGlobal: true}),
    HttpClientModule.forRoot({
      headers: {'User-Agent': 'zelar-api/1.0'},
      timeout: '10s',
    }),
    AuthModule,
    CategoriesModule,
    RegionsModule,
    MonitoringsModule,
    OccurrenceFollowUpsModule,
    OccurrencesModule,
    OccurrenceRegistrationModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
