import {describe, expect, it} from 'vitest';
import {productionUsers} from './production-seed-config.js';

describe('productionUsers', () => {
  it('builds administrator and moderator seeds from secret values', () => {
    expect(
      productionUsers({
        PRODUCTION_ADMIN_EMAIL: 'admin@example.test',
        PRODUCTION_ADMIN_PASSWORD: 'admin-password',
        PRODUCTION_MODERATOR_EMAIL: 'moderator@example.test',
        PRODUCTION_MODERATOR_PASSWORD: 'moderator-password',
      }),
    ).toEqual([
      {
        name: 'Administrador do Sistema',
        email: 'admin@example.test',
        password: 'admin-password',
        role: 'ADMIN',
      },
      {
        name: 'Moderador de Ocorrências',
        email: 'moderator@example.test',
        password: 'moderator-password',
        role: 'MODERATOR',
      },
    ]);
  });

  it.each([
    'PRODUCTION_ADMIN_EMAIL',
    'PRODUCTION_ADMIN_PASSWORD',
    'PRODUCTION_MODERATOR_EMAIL',
    'PRODUCTION_MODERATOR_PASSWORD',
  ])('rejects missing %s', missing => {
    const environment = {
      PRODUCTION_ADMIN_EMAIL: 'admin@example.test',
      PRODUCTION_ADMIN_PASSWORD: 'admin-password',
      PRODUCTION_MODERATOR_EMAIL: 'moderator@example.test',
      PRODUCTION_MODERATOR_PASSWORD: 'moderator-password',
    };
    delete environment[missing as keyof typeof environment];

    expect(() => productionUsers(environment)).toThrow(missing);
  });
});
