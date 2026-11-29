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

export class CreateMonitoringDto {
  @ApiPropertyOptional({description: 'Região monitorada', minimum: 1})
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @IsPositive()
  regionId?: number;

  @ApiPropertyOptional({description: 'Categoria monitorada', minimum: 1})
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @IsPositive()
  categoryId?: number;

  @HasMonitoringCriteria()
  declare private readonly criteriaCheck: true;

  hasCriteria(): boolean {
    return (
      (this.regionId !== undefined && this.regionId !== null) ||
      (this.categoryId !== undefined && this.categoryId !== null)
    );
  }
}
