import {BadRequestException, ValidationPipe} from '@nestjs/common';
import {describe, expect, it} from 'vitest';
import {CreateMonitoringDto} from './create-monitoring.dto.js';

describe('CreateMonitoringDto', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  const metadata = {
    type: 'body' as const,
    metatype: CreateMonitoringDto,
    data: '',
  };

  it('accepts only regionId', async () => {
    await expect(pipe.transform({regionId: 1}, metadata)).resolves.toEqual({
      regionId: 1,
    });
  });

  it('accepts only categoryId', async () => {
    await expect(pipe.transform({categoryId: 2}, metadata)).resolves.toEqual({
      categoryId: 2,
    });
  });

  it('accepts both regionId and categoryId', async () => {
    await expect(
      pipe.transform({regionId: 1, categoryId: 2}, metadata),
    ).resolves.toEqual({
      regionId: 1,
      categoryId: 2,
    });
  });

  it('rejects empty criteria when neither regionId nor categoryId is provided', async () => {
    await expect(pipe.transform({}, metadata)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it.each([
    {regionId: 0},
    {regionId: -1},
    {regionId: 1.5},
    {regionId: '1'},
    {regionId: null},
    {categoryId: 0},
    {categoryId: -2},
    {categoryId: 2.5},
    {categoryId: 'abc'},
    {categoryId: null},
    {regionId: 1, categoryId: null},
    {regionId: null, categoryId: 2},
  ])('rejects invalid criterion payload: %j', async payload => {
    await expect(pipe.transform(payload, metadata)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects unexpected fields', async () => {
    await expect(
      pipe.transform({regionId: 1, userId: 99}, metadata),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
