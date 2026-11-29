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

export class OccurrenceImageDto {
  @IsString()
  @IsNotEmpty()
  originalname!: string;

  @IsIn(OCCURRENCE_IMAGE_MIME_TYPES)
  mimetype!: string;

  @IsInt()
  @IsPositive()
  @Max(MAX_OCCURRENCE_IMAGE_BYTES)
  size!: number;

  @IsInstance(Buffer)
  buffer!: Buffer;
}

export class CreateOccurrenceDto {
  @Transform(({value}: {value: unknown}) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title!: string;

  @Transform(({value}: {value: unknown}) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description!: string;

  @IsNumber({allowNaN: false, allowInfinity: false})
  @Min(-90)
  @Max(90)
  latitude!: number;

  @IsNumber({allowNaN: false, allowInfinity: false})
  @Min(-180)
  @Max(180)
  longitude!: number;

  @IsInt()
  @IsPositive()
  categoryId!: number;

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
