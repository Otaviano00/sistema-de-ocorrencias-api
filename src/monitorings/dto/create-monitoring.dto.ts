import {ApiPropertyOptional} from '@nestjs/swagger';
import {
  registerDecorator,
  ValidationOptions,
  IsInt,
  IsPositive,
  ValidateIf,
} from 'class-validator';

function HasMonitoringCriteria(options?: ValidationOptions) {
  return (object: object, propertyName: string) => {
    registerDecorator({
      name: 'hasMonitoringCriteria',
      target: object.constructor,
      propertyName,
      options,
      validator: {
        validate: (_value: unknown, args) => {
          const dto = args?.object as CreateMonitoringDto | undefined;
          if (!dto) return false;
          return (
            (dto.regionId !== undefined && dto.regionId !== null) ||
            (dto.categoryId !== undefined && dto.categoryId !== null)
          );
        },
        defaultMessage: () =>
          'Informe ao menos uma região ou categoria para monitorar.',
      },
    });
  };
}

/**
 * Input DTO for creating a monitoring subscription on a region and/or category.
 *
 * **Structural invariant:**
 * - At least one of `regionId` or `categoryId` must be defined and non-null
 *   (`hasCriteria() === true`), and any provided identifier is a positive
 *   integer (`>= 1`).
 */
export class CreateMonitoringDto {
  /**
   * Optional identifier of the region to monitor.
   *
   * **Input assertion (precondition):**
   * - When defined, must be a positive integer (`Number.isInteger(regionId) && regionId >= 1`).
   */
  @ApiPropertyOptional({description: 'Região monitorada', minimum: 1})
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @IsPositive()
  regionId?: number;

  /**
   * Optional identifier of the category to monitor.
   *
   * **Input assertion (precondition):**
   * - When defined, must be a positive integer (`Number.isInteger(categoryId) && categoryId >= 1`).
   */
  @ApiPropertyOptional({description: 'Categoria monitorada', minimum: 1})
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @IsPositive()
  categoryId?: number;

  @HasMonitoringCriteria()
  declare private readonly criteriaCheck: true;

  /**
   * Checks whether at least one monitoring criterion (`regionId` or
   * `categoryId`) is specified.
   *
   * @returns `true` if `regionId` or `categoryId` is defined and non-null;
   * `false` otherwise.
   *
   * **Output assertion (postcondition):**
   * - Returns `(regionId != null) || (categoryId != null)` without mutating
   *   the DTO.
   */
  hasCriteria(): boolean {
    return (
      (this.regionId !== undefined && this.regionId !== null) ||
      (this.categoryId !== undefined && this.categoryId !== null)
    );
  }
}
