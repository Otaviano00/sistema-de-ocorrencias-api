import {ConfigService} from '@nestjs/config';
import {describe, expect, it} from 'vitest';
import {NominatimClientConfig} from './nominatim-client.config.js';

describe('NominatimClientConfig', () => {
  it('configures the client from the environment', () => {
    const config = new NominatimClientConfig(
      new ConfigService({
        NOMINATIM_API_URL: 'https://nominatim.test/reverse',
        NOMINATIM_TIMEOUT_MS: 2000,
      }),
    );

    expect(config.createHttpClientOptions()).toEqual({
      baseUrl: 'https://nominatim.test',
      timeout: '2000ms',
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
    });
  });

  it('uses the public Nominatim URL when configuration is absent', () => {
    const config = new NominatimClientConfig(new ConfigService({}));
    expect(config.createHttpClientOptions().baseUrl).toBe(
      'https://nominatim.openstreetmap.org',
    );
  });

  it('uses the public Nominatim URL when configuration is empty', () => {
    const config = new NominatimClientConfig(
      new ConfigService({NOMINATIM_API_URL: ''}),
    );
    expect(config.createHttpClientOptions().baseUrl).toBe(
      'https://nominatim.openstreetmap.org',
    );
  });
});
