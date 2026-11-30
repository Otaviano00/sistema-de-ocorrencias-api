import {ApiProperty, ApiPropertyOptional} from '@nestjs/swagger';
import {Type} from 'class-transformer';
import {Transform} from 'class-transformer';
import {
  IsIn,
  IsInstance,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export const OCCURRENCE_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;
export const MAX_OCCURRENCE_IMAGE_BYTES = 5 * 1024 * 1024;

/**
 * Uploaded image metadata attached to an occurrence.
 *
 * **Structural invariant:**
 * - `mimetype` belongs to `OCCURRENCE_IMAGE_MIME_TYPES`, `1 <= size <= 5 MiB`,
 *   and `buffer` is a Node.js `Buffer` instance.
 */
export class OccurrenceImageDto {
  @ApiProperty({example: 'buraco.jpg'})
  @IsString()
  @IsNotEmpty()
  originalname!: string;

  @ApiProperty({enum: OCCURRENCE_IMAGE_MIME_TYPES})
  @IsIn(OCCURRENCE_IMAGE_MIME_TYPES)
  mimetype!: string;

  @ApiProperty({minimum: 1, maximum: MAX_OCCURRENCE_IMAGE_BYTES})
  @IsInt()
  @IsPositive()
  @Max(MAX_OCCURRENCE_IMAGE_BYTES)
  size!: number;

  @ApiProperty({type: 'string', format: 'binary'})
  @IsInstance(Buffer)
  buffer!: Buffer;
}

/**
 * Input DTO containing the data required to prepare a new occurrence.
 *
 * **Structural invariant:**
 * - `title` (1..120 chars) and `description` (1..2000 chars) are trimmed
 *   non-empty strings, `latitude` is in `[-90, 90]`, `longitude` is in
 *   `[-180, 180]`, and `categoryId` is a positive integer.
 */
export class CreateOccurrenceDto {
  @ApiProperty({example: 'Buraco na via', maxLength: 120})
  @Transform(({value}: {value: unknown}) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title!: string;

  @ApiProperty({example: 'Via danificada na quadra 10.', maxLength: 2000})
  @Transform(({value}: {value: unknown}) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description!: string;

  @ApiProperty({example: -15.763, minimum: -90, maximum: 90})
  @Transform(({value}: {value: unknown}) =>
    typeof value === 'string' ? Number(value) : value,
  )
  @IsNumber({allowNaN: false, allowInfinity: false})
  @Min(-90)
  @Max(90)
  latitude!: number;

  @ApiProperty({example: -47.878, minimum: -180, maximum: 180})
  @Transform(({value}: {value: unknown}) =>
    typeof value === 'string' ? Number(value) : value,
  )
  @IsNumber({allowNaN: false, allowInfinity: false})
  @Min(-180)
  @Max(180)
  longitude!: number;

  @ApiProperty({example: 2, minimum: 1})
  @Transform(({value}: {value: unknown}) =>
    typeof value === 'string' ? Number(value) : value,
  )
  @IsInt()
  @IsPositive()
  categoryId!: number;

  @ApiPropertyOptional({type: () => OccurrenceImageDto})
  @IsOptional()
  @ValidateNested()
  @Type(() => OccurrenceImageDto)
  image?: OccurrenceImageDto;
}

export type PreparedOccurrence = {
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  regionId: number;
  categoryId: number;
  image?: OccurrenceImageDto;
};
