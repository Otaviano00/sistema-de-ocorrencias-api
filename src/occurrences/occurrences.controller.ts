import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import {OccurrencesService} from './occurrences.service.js';

const MAX_OCCURRENCE_ID = 2_147_483_647;

@Controller('occurrences')
export class OccurrencesController {
  constructor(private readonly occurrencesService: OccurrencesService) {}

  @Get()
  findAll() {
    return this.occurrencesService.findAll();
  }

  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number) {
    if (id < 1 || id > MAX_OCCURRENCE_ID) {
      throw new BadRequestException(
        'ID da ocorrência fora do intervalo válido',
      );
    }

    return this.occurrencesService.findById(id);
  }
}
