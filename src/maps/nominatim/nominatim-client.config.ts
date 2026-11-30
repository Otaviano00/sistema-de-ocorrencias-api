import {Injectable} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {
  Duration,
  HttpClientFactoryOptions,
  HttpClientOptionsFactory,
} from '@nestjs/http-client';

@Injectable()
export class NominatimClientConfig implements HttpClientOptionsFactory {
  constructor(private readonly config: ConfigService) {}

  createHttpClientOptions(): HttpClientFactoryOptions {
    const configuredUrl =
      this.config.get<string>('NOMINATIM_API_URL') ||
      'https://nominatim.openstreetmap.org';
    const timeoutMs = Number(
      this.config.get<string | number>('NOMINATIM_TIMEOUT_MS', 5000),
    );
    const timeout =
      Number.isFinite(timeoutMs) && timeoutMs > 0
        ? (`${timeoutMs}ms` as Duration)
        : this.config.get<Duration>('NOMINATIM_TIMEOUT', '5s');

    return {
      baseUrl: configuredUrl.replace(/\/(?:reverse|search)\/?$/, ''),
      timeout,
      retry: {
        attempts: 3,
        methods: ['GET'],
        statusCodes: [408, 429, 500, 502, 503, 504],
        backoff: {
          delay: '1s',
          factor: 2,
          maxDelay: '5s',
          jitter: 'full',
        },
      },
    };
  }
}
