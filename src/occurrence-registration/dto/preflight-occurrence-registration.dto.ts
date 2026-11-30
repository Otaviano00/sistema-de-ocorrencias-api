import {ApiProperty} from '@nestjs/swagger';
import {IsInt, IsNumber, IsPositive, Max, Min} from 'class-validator';

/**
 * Input DTO for preflight validation of occurrence registration coordinates
 * and category.
 *
 * **Structural invariant:**
 * - `latitude` is in `[-90, 90]`, `longitude` is in `[-180, 180]`, and
 *   `categoryId` is a positive integer.
 */
export class PreflightOccurrenceRegistrationDto {
  @ApiProperty({example: -15.763, minimum: -90, maximum: 90})
  @IsNumber({allowNaN: false, allowInfinity: false})
  @Min(-90)
  @Max(90)
  latitude!: number;

  @ApiProperty({example: -47.878, minimum: -180, maximum: 180})
  @IsNumber({allowNaN: false, allowInfinity: false})
  @Min(-180)
  @Max(180)
  longitude!: number;

  @ApiProperty({example: 2, minimum: 1})
  @IsInt()
  @IsPositive()
  categoryId!: number;
}
