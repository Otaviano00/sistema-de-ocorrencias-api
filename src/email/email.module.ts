import {Module} from '@nestjs/common';
import {EmailService} from './email.service.js';
import {HttpClientModule} from '@nestjs/http-client';
import {ConfigModule} from '@nestjs/config';
import {ResendClientConfig} from './http-client/resend/resend-client.config.js';

/**
 * Module responsible for outbound email delivery via the Resend HTTP API.
 *
 * Registers a named `'resend'` `HttpClient` configured by
 * {@link ResendClientConfig} and exports {@link EmailService}.
 *
 * **Structural invariant:**
 * - The `'resend'` HTTP client is configured with `ConfigModule` before
 *   {@link EmailService} is instantiated.
 */
@Module({
  imports: [
    HttpClientModule.registerAsync({
      name: 'resend',
      imports: [ConfigModule],
      useClass: ResendClientConfig,
    }),
  ],
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule {}
