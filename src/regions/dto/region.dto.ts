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

export class ActivateRegionDto {
  @ApiProperty({example: '123456'})
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  providerId!: string;

  @ApiProperty({example: 'Asa Norte'})
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiProperty({example: 'Brasília'})
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  municipality!: string;

  @ApiProperty({example: 'Distrito Federal'})
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  state!: string;
}

export class UpdateRegionDto {
  @ApiProperty({example: true})
  @IsBoolean()
  isActive!: boolean;
}

export class VerifyRegionCoordinatesDto {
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
}
