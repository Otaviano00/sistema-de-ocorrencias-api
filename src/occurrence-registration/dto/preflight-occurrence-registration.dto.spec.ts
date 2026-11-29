import {validate} from 'class-validator';
import {describe, expect, it} from 'vitest';
import {PreflightOccurrenceRegistrationDto} from './preflight-occurrence-registration.dto.js';

const valid = {
  latitude: -15.763,
  longitude: -47.878,
  categoryId: 2,
};

describe('PreflightOccurrenceRegistrationDto', () => {
  it('accepts valid registration coordinates and an active-category identifier', async () => {
    const dto = Object.assign(new PreflightOccurrenceRegistrationDto(), valid);
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each([
    {},
    {...valid, latitude: '-15.763'},
    {...valid, latitude: 90.01},
    {...valid, longitude: -180.01},
    {...valid, categoryId: undefined},
    {...valid, categoryId: 0},
    {...valid, categoryId: 1.5},
    {...valid, categoryId: '2'},
  ])('rejects an invalid preflight payload %j', async payload => {
    const dto = Object.assign(
      new PreflightOccurrenceRegistrationDto(),
      payload,
    );
    expect(await validate(dto)).not.toHaveLength(0);
  });
});
