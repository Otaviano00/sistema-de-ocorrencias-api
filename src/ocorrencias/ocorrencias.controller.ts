import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import {OcorrenciasService} from './ocorrencias.service.js';

const MAX_OCCURRENCE_ID = 2_147_483_647;

@Controller('ocorrencias')
export class OcorrenciasController {
  constructor(private readonly ocorrenciasService: OcorrenciasService) {}

  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number) {
    if (id < 1 || id > MAX_OCCURRENCE_ID) {
      throw new BadRequestException(
        'ID da ocorrência fora do intervalo válido',
      );
    }

    return this.ocorrenciasService.findById(id);
  }
}
