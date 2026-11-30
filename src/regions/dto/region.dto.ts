import {ApiProperty} from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * Input DTO for activating or registering a geographic region from map
 * provider data.
 *
 * **Structural invariant:**
 * - All fields (`providerId`, `name`, `municipality`, `state`) are non-empty
 *   `string` values respecting the maximum lengths enforced by validation
 *   decorators.
 */
export class ActivateRegionDto {
  /**
   * Unique identifier of the region in the external map provider.
   *
   * **Input assertion (precondition):**
   * - Must be a non-empty `string` of at most 100 characters.
   */
  @ApiProperty({example: '123456'})
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  providerId!: string;

  /**
   * Name of the supported region or neighborhood.
   *
   * **Input assertion (precondition):**
   * - Must be a non-empty `string` of at most 120 characters.
   */
  @ApiProperty({example: 'Asa Norte'})
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  /**
   * Name of the municipality to which the region belongs.
   *
   * **Input assertion (precondition):**
   * - Must be a non-empty `string` of at most 120 characters.
   */
  @ApiProperty({example: 'Brasília'})
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  municipality!: string;

  /**
   * State or federative unit where the region is located.
   *
   * **Input assertion (precondition):**
   * - Must be a non-empty `string` of at most 120 characters.
   */
  @ApiProperty({example: 'Distrito Federal'})
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  state!: string;
}

/**
 * Input DTO for updating a region's activation status.
 *
 * **Structural invariant:**
 * - `isActive` is always an explicit boolean value (`true` or `false`).
 */
export class UpdateRegionDto {
  /**
   * Indicates whether the region should remain active (`true`) or inactive
   * (`false`).
   *
   * **Input assertion (precondition):**
   * - Must be a valid boolean.
   */
  @ApiProperty({example: true})
  @IsBoolean()
  isActive!: boolean;
}

/**
 * Input DTO for checking coverage from WGS84 geographic coordinates.
 *
 * **Structural invariant:**
 * - `latitude` lies in the closed interval `[-90, 90]` and `longitude` lies
 *   in the closed interval `[-180, 180]`, both finite and not `NaN`.
 */
export class VerifyRegionCoordinatesDto {
  /**
   * Geographic latitude in decimal degrees (WGS84).
   *
   * **Input assertion (precondition):**
   * - Finite number such that `-90 <= latitude <= 90`.
   */
  @ApiProperty({example: -15.763, minimum: -90, maximum: 90})
  @IsNumber({allowNaN: false, allowInfinity: false})
  @Min(-90)
  @Max(90)
  latitude!: number;

  /**
   * Geographic longitude in decimal degrees (WGS84).
   *
   * **Input assertion (precondition):**
   * - Finite number such that `-180 <= longitude <= 180`.
   */
  @ApiProperty({example: -47.878, minimum: -180, maximum: 180})
  @IsNumber({allowNaN: false, allowInfinity: false})
  @Min(-180)
  @Max(180)
  longitude!: number;
}
