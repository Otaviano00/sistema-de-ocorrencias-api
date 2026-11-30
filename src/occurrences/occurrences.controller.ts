import {ApiBearerAuth, ApiOperation, ApiTags} from '@nestjs/swagger';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import {FileInterceptor} from '@nestjs/platform-express';
import {Auth} from '../auth/auth.decorator.js';
import {CreateOccurrenceDto} from '../occurrence-registration/dto/create-occurrence.dto.js';
import {OccurrenceStatisticsQueryDto} from './dto/occurrence-statistics-query.dto.js';
import {ValidateOccurrenceDto} from './dto/validate-occurrence.dto.js';
import {OccurrencesService} from './occurrences.service.js';

const MAX_OCCURRENCE_ID = 2_147_483_647;
type AuthenticatedRequest = {user: {id: number}};
type UploadedImage = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

@ApiTags('ocorrências')
@Controller('occurrences')
export class OccurrencesController {
  constructor(private readonly occurrencesService: OccurrencesService) {}

  @Get()
  @ApiOperation({summary: 'Listar ocorrências'})
  findAll() {
    return this.occurrencesService.findAll();
  }

  @Get('statistics')
  @ApiOperation({summary: 'Consultar estatísticas das ocorrências'})
  getStatistics(@Query() query: OccurrenceStatisticsQueryDto) {
    return this.occurrencesService.getStatistics(query);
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
  @ApiOperation({summary: 'Cadastrar ocorrência'})
  @ApiBearerAuth()
  @Auth()
  @UseInterceptors(
    FileInterceptor('image', {
      limits: {files: 1, fileSize: 5 * 1024 * 1024},
      fileFilter: (_request, file, callback) => {
        if (
          !['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
        ) {
          callback(
            new BadRequestException('Tipo de imagem não permitido.'),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  create(
    @Body() dto: CreateOccurrenceDto,
    @UploadedFile() image: UploadedImage | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    if (image) {
      dto.image = {
        originalname: image.originalname,
        mimetype: image.mimetype,
        size: image.size,
        buffer: image.buffer,
      };
    }
    return this.occurrencesService.create(dto, request.user.id);
  }
}
