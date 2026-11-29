import 'reflect-metadata';
import {BadRequestException, ValidationPipe} from '@nestjs/common';
import {plainToInstance} from 'class-transformer';
import {validate} from 'class-validator';
import {describe, expect, it} from 'vitest';
import {
  CreateOccurrenceDto,
  MAX_OCCURRENCE_IMAGE_BYTES,
  OCCURRENCE_IMAGE_MIME_TYPES,
} from './create-occurrence.dto.js';

const valid = {
  title: 'Buraco na via',
  description: 'Há um buraco próximo ao cruzamento principal.',
  latitude: -15.763,
  longitude: -47.878,
  categoryId: 2,
};

const image = {
  originalname: 'buraco.jpg',
  mimetype: 'image/jpeg',
  size: 1024,
  buffer: Buffer.from('image'),
};

async function errors(payload: object) {
  return validate(plainToInstance(CreateOccurrenceDto, payload));
}

describe('CreateOccurrenceDto', () => {
  it('accepts the required fields and an optional image payload', async () => {
    await expect(errors(valid)).resolves.toHaveLength(0);
    await expect(errors({...valid, image})).resolves.toHaveLength(0);
  });

  it.each([
    {},
    {...valid, title: '   '},
    {...valid, title: 'x'.repeat(121)},
    {...valid, description: ''},
    {...valid, description: '   '},
    {...valid, description: 'x'.repeat(2001)},
    {...valid, title: 1},
    {...valid, latitude: -90.01},
    {...valid, longitude: 180.01},
    {...valid, categoryId: 0},
  ])('rejects invalid occurrence data %j', async payload => {
    expect(await errors(payload)).not.toHaveLength(0);
  });

  it('trims the title and description after transformation', () => {
    const dto = plainToInstance(CreateOccurrenceDto, {
      ...valid,
      title: '  Buraco  ',
      description: '  Detalhes  ',
    });

    expect(dto.title).toBe('Buraco');
    expect(dto.description).toBe('Detalhes');
  });

  it('rejects additional fields under the application validation pipe', async () => {
    const pipe = new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    await expect(
      pipe.transform(
        {...valid, extra: true},
        {
          type: 'body',
          metatype: CreateOccurrenceDto,
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each([
    {...image, mimetype: 'application/pdf'},
    {...image, size: MAX_OCCURRENCE_IMAGE_BYTES + 1},
    {...image, size: 0},
    {...image, buffer: null},
    {...image, originalname: ''},
  ])('rejects an invalid image payload %#', async invalidImage => {
    const result = await errors({...valid, image: invalidImage});
    expect(result.map(error => error.property)).toContain('image');
  });

  it('documents the supported image types and size limit', () => {
    expect(OCCURRENCE_IMAGE_MIME_TYPES).toEqual([
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);
    expect(MAX_OCCURRENCE_IMAGE_BYTES).toBe(5 * 1024 * 1024);
  });
});
