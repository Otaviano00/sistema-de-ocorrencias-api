import {ApiProperty} from '@nestjs/swagger';
import {Transform} from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

/**
 * Input DTO for creating and updating a category name.
 *
 * **Structural invariant:**
 * - After transformation and validation by `ValidationPipe`, `name` is a
 *   trimmed `string` (`name === name.trim()`), non-empty (`name.length >= 1`),
 *   and at most 100 characters long (`name.length <= 100`).
 */
export class CategoryNameDto {
  /**
   * Human-readable name of the occurrence category.
   *
   * **Input assertion (precondition):**
   * - Must be a non-empty `string` after trimming leading/trailing whitespace,
   *   with length between 1 and 100 characters.
   */
  @ApiProperty({example: 'Iluminação pública', maxLength: 100})
  @Transform(({value}: {value: unknown}) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;
}

export class UpdateCategoryDto {
  @Transform(({value}: {value: unknown}) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
