import {validate} from 'class-validator';
import {describe, expect, it} from 'vitest';
import {
  ActivateRegionDto,
  UpdateRegionDto,
  VerifyRegionCoordinatesDto,
} from './region.dto.js';

describe('region DTOs', () => {
  it('requires complete geographic context', async () => {
    const dto = Object.assign(new ActivateRegionDto(), {
      providerId: '123',
      name: 'Asa Norte',
      municipality: 'Brasília',
      state: '',
    });
    const errors = await validate(dto);
    expect(errors.map(error => error.property)).toContain('state');
  });

  it('rejects non-boolean activation states', async () => {
    const dto = Object.assign(new UpdateRegionDto(), {isActive: 'false'});
    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('accepts valid coordinate boundaries including zero', async () => {
    for (const coords of [
      {latitude: -15.7939, longitude: -47.8828},
      {latitude: 0, longitude: 0},
      {latitude: -90, longitude: -180},
      {latitude: 90, longitude: 180},
    ]) {
      const dto = Object.assign(new VerifyRegionCoordinatesDto(), coords);
      expect(await validate(dto)).toHaveLength(0);
    }
  });

  it.each([
    {latitude: '-15.7939', longitude: -47.8828},
    {latitude: -15.7939, longitude: '-47.8828'},
    {latitude: null, longitude: -47.8828},
    {latitude: -15.7939, longitude: undefined},
    {latitude: Number.NaN, longitude: -47.8828},
    {latitude: -15.7939, longitude: Number.POSITIVE_INFINITY},
    {latitude: -90.01, longitude: 0},
    {latitude: 90.01, longitude: 0},
    {latitude: 0, longitude: -180.01},
    {latitude: 0, longitude: 180.01},
  ])('rejects invalid verification coordinates %j', async payload => {
    const dto = Object.assign(new VerifyRegionCoordinatesDto(), payload);
    expect(await validate(dto)).not.toHaveLength(0);
  });
});
