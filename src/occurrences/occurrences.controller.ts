import {ApiBearerAuth, ApiOperation, ApiTags} from '@nestjs/swagger';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import {Auth} from '../auth/auth.decorator.js';
import {CreateOccurrenceDto} from '../occurrence-registration/dto/create-occurrence.dto.js';
import {ValidateOccurrenceDto} from './dto/validate-occurrence.dto.js';
import {OccurrencesService} from './occurrences.service.js';

const MAX_OCCURRENCE_ID = 2_147_483_647;
type AuthenticatedRequest = {user: {id: number}};

@ApiTags('ocorrências')
@Controller('occurrences')
export class OccurrencesController {
  constructor(private readonly occurrencesService: OccurrencesService) {}

  @Get()
  @ApiOperation({summary: 'Listar ocorrências'})
  findAll() {
    return this.occurrencesService.findAll();
  }

  @Get(':id')
  @ApiOperation({summary: 'Consultar ocorrência'})
  findById(@Param('id', ParseIntPipe) id: number) {
    if (id < 1 || id > MAX_OCCURRENCE_ID)
      throw new BadRequestException(
        'ID da ocorrência fora do intervalo válido',
      );
    return this.occurrencesService.findById(id);
  }

  @Patch(':id/validate')
  @ApiBearerAuth()
  @ApiOperation({summary: 'Validar ocorrência'})
  @Auth('MODERATOR')
  validate(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ValidateOccurrenceDto,
  ) {
    void body;
    void body;
    return this.occurrencesService.validate(id);
  }

  @Patch(':id/conclude')
  @ApiBearerAuth()
  @ApiOperation({summary: 'Concluir ocorrência'})
  @Auth('MODERATOR')
  conclude(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ValidateOccurrenceDto,
  ) {
    void body;
    return this.occurrencesService.conclude(id);
  }

  @Post()
  @Auth()
  create(
    @Body() dto: CreateOccurrenceDto,
    @Headers('idempotency-key') requestKey: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    const normalizedKey = requestKey?.trim();
    if (!normalizedKey || normalizedKey.length > 128)
      throw new BadRequestException('Cabeçalho Idempotency-Key inválido.');
    return this.occurrencesService.create(request.user.id, dto, normalizedKey);
  }
}
