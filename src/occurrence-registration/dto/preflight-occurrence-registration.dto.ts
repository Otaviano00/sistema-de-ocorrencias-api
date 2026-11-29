import {IsInt, IsNumber, IsPositive, Max, Min} from 'class-validator';

export class PreflightOccurrenceRegistrationDto {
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
}
