import {Injectable} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {
  Duration,
  HttpClientFactoryOptions,
  HttpClientOptionsFactory,
} from '@nestjs/http-client';

/**
 * HTTP client configuration factory for the Resend email API.
 *
 * **Structural invariant:**
 * - `this.config` references a valid {@link ConfigService} containing
 *   `RESEND_API_URL` and `RESEND_API_TOKEN`.
 */
@Injectable()
export class ResendClientConfig implements HttpClientOptionsFactory {
  /**
   * Initializes the Resend HTTP client configuration factory.
   *
   * @param config {@link ConfigService} used to read Resend environment
   * settings.
   *
   * **Input assertion (precondition):**
   * - `config != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.config === config`.
   */
  constructor(private readonly config: ConfigService) {}

  /**
   * Builds the `HttpClientFactoryOptions` for the `'resend'` client.
   *
   * @returns HTTP client configuration with base URL, Bearer authorization,
   * timeout, and retry/backoff policy.
   *
   * **Input assertion (precondition):**
   * - `RESEND_API_URL` and `RESEND_API_TOKEN` are defined in `this.config`.
   *
   * **Output assertion (postcondition):**
   * - Returns options with `baseUrl`, `Authorization: Bearer ...`, `timeout`
   *   (default `'5s'`), and retry policy for `POST` requests (3 attempts).
   */
  createHttpClientOptions(): HttpClientFactoryOptions {
    return {
      baseUrl: this.config.getOrThrow<string>('RESEND_API_URL'),
      headers: {
        authorization: `Bearer ${this.config.getOrThrow<string>('RESEND_API_TOKEN')}`,
      },
      timeout: this.config.get<Duration>('RESEND_TIMEOUT', '5s'),
      retry: {
        attempts: 3,
        methods: ['POST'],
        statusCodes: [408, 429, 500, 502, 503, 504],
        backoff: {
          delay: '200ms',
          factor: 2,
          maxDelay: '5s',
          jitter: 'full',
        },
      },
    };
  }
}
