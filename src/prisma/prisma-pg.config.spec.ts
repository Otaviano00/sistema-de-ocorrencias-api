import {afterEach, describe, expect, it} from 'vitest';
import {createPrismaPgConfig} from './prisma-pg.config.js';

describe('createPrismaPgConfig', () => {
  const originalNodeEnv = process.env['NODE_ENV'];

  afterEach(() => {
    process.env['NODE_ENV'] = originalNodeEnv;
  });

  it('requires TLS in production when sslmode is absent', () => {
    process.env['NODE_ENV'] = 'production';

    expect(
      createPrismaPgConfig(
        'postgresql://user:password@database.example.com:5432/app',
      ),
    ).toEqual({
      connectionString:
        'postgresql://user:password@database.example.com:5432/app',
      ssl: {rejectUnauthorized: false},
    });
  });

  it('respects sslmode provided by the database URL', () => {
    process.env['NODE_ENV'] = 'production';

    expect(
      createPrismaPgConfig(
        'postgresql://user:password@database.example.com:5432/app?sslmode=require',
      ),
    ).toEqual({
      connectionString:
        'postgresql://user:password@database.example.com:5432/app?sslmode=require',
    });
  });

  it('keeps TLS disabled for the local development database', () => {
    process.env['NODE_ENV'] = 'development';

    expect(
      createPrismaPgConfig(
        'postgresql://postgres:postgres@db:5432/ocorrencias?schema=public',
      ),
    ).toEqual({
      connectionString:
        'postgresql://postgres:postgres@db:5432/ocorrencias?schema=public',
    });
  });
});
