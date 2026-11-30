import {describe, expect, it} from 'vitest';
import {
  PRODUCTION_CATEGORIES,
  PRODUCTION_REGIONS,
} from './production-seed-data.js';

describe('production seed reference data', () => {
  it('has unique names and provider identifiers', () => {
    expect(new Set(PRODUCTION_CATEGORIES.map(item => item.name)).size).toBe(
      PRODUCTION_CATEGORIES.length,
    );
    expect(new Set(PRODUCTION_REGIONS.map(item => item.providerId)).size).toBe(
      PRODUCTION_REGIONS.length,
    );
  });

  it('includes Samambaia with the production coordinates', () => {
    expect(PRODUCTION_REGIONS).toContainEqual({
      providerId: 'seed-samambaia',
      name: 'Samambaia',
      municipality: 'Samambaia',
      state: 'Distrito Federal',
      coordinates: {latitude: -15.88593, longitude: -48.10998},
    });
  });
});
