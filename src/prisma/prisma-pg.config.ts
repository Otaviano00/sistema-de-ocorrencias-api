import type {PoolConfig} from 'pg';

export function createPrismaPgConfig(connectionString: string): PoolConfig {
  const config: PoolConfig = {connectionString};
  const url = new URL(connectionString);

  if (
    process.env['NODE_ENV'] === 'production' &&
    !url.searchParams.has('sslmode')
  ) {
    config.ssl = {rejectUnauthorized: false};
  }

  return config;
}
