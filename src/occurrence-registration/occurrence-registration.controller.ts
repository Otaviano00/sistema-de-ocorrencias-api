import {ApiBearerAuth, ApiOperation, ApiTags} from '@nestjs/swagger';
import {Body, Controller, HttpCode, Post} from '@nestjs/common';
import {Auth} from '../auth/auth.decorator.js';
import {PreflightOccurrenceRegistrationDto} from './dto/preflight-occurrence-registration.dto.js';
import {OccurrenceRegistrationService} from './occurrence-registration.service.js';

@ApiTags('registro-de-ocorrências')
@ApiBearerAuth()
@Controller('occurrence-registration')
export class OccurrenceRegistrationController {
  constructor(private readonly service: OccurrenceRegistrationService) {}

  @Post('preflight')
  @ApiOperation({summary: 'Pré-validar registro de ocorrência'})
  @HttpCode(200)
  @Auth()
  preflight(@Body() dto: PreflightOccurrenceRegistrationDto) {
    return this.service.preflight(dto);
  }
}
