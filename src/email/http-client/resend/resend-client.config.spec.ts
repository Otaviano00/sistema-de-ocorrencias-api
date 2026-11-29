import {ConfigService} from '@nestjs/config';
import {describe, expect, it, vi} from 'vitest';
import {ResendClientConfig} from './resend-client.config.js';

describe('ResendClientConfig', () => {
  it.each([undefined, '10s'])('uses timeout override %s', timeout => {
    const config = {
      getOrThrow: vi.fn((key: string) =>
        key === 'RESEND_API_URL' ? 'https://email.example.com' : 'token',
      ),
      get: vi.fn().mockReturnValue(timeout ?? '5s'),
    };
    const factory = new ResendClientConfig(config as unknown as ConfigService);

    expect(factory.createHttpClientOptions()).toMatchObject({
      baseUrl: 'https://email.example.com',
      timeout: timeout ?? '5s',
    });
  });
});
