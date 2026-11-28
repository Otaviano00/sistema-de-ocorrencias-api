import {Controller, Get, Param, ParseIntPipe} from '@nestjs/common';
import {OcorrenciasService} from './ocorrencias.service.js';

@Controller('ocorrencias')
export class OcorrenciasController {
  constructor(private readonly ocorrenciasService: OcorrenciasService) {}

  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number) {
    return this.ocorrenciasService.findById(id);
  }
}
