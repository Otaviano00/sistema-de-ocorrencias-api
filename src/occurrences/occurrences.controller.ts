import {ApiBearerAuth, ApiOperation, ApiTags} from '@nestjs/swagger';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  StreamableFile,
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

/**
 * REST controller for occurrence endpoints (`/occurrences`).
 *
 * **Structural invariant:**
 * - `this.occurrencesService` references a valid {@link OccurrencesService}
 *   instance injected by NestJS.
 * - Moderation endpoints (`validate`, `conclude`) require the `MODERATOR`
 *   role, and creation (`POST /occurrences`) requires JWT authentication.
 */
@ApiTags('ocorrências')
@Controller('occurrences')
export class OccurrencesController {
  /**
   * Initializes the occurrences controller.
   *
   * @param occurrencesService Occurrences service injected by NestJS.
   *
   * **Input assertion (precondition):**
   * - `occurrencesService != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.occurrencesService === occurrencesService`.
   */
  constructor(private readonly occurrencesService: OccurrencesService) {}

  /**
   * Lists summary coordinates and statuses of all occurrences
   * (`GET /occurrences`).
   *
   * @returns List of occurrence summaries.
   *
   * **Input assertion (precondition):**
   * - Public HTTP `GET /occurrences` request.
   *
   * **Output assertion (postcondition):**
   * - Returns `occurrencesService.findAll()` with no side effects.
   */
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

  /**
   * Retrieves full details of an occurrence by ID (`GET /occurrences/:id`).
   *
   * @param id Numeric occurrence identifier within `[1, 2_147_483_647]`.
   * @returns Occurrence detail object.
   * @throws {BadRequestException} When `id` is outside `[1, MAX_OCCURRENCE_ID]`.
   * @throws {NotFoundException} When no occurrence exists with `id`.
   *
   * **Input assertion (precondition):**
   * - `id` is an integer parsed by `ParseIntPipe` satisfying
   *   `1 <= id <= 2_147_483_647`.
   *
   * **Output assertion (postcondition):**
   * - If `id` is out of range, throws `BadRequestException` (HTTP 400).
   * - Otherwise returns `occurrencesService.findById(id)` or propagates
   *   `NotFoundException` (HTTP 404).
   */
  @Get(':id')
  @ApiOperation({summary: 'Consultar ocorrência'})
  findById(@Param('id', ParseIntPipe) id: number) {
    if (id < 1 || id > MAX_OCCURRENCE_ID)
      throw new BadRequestException(
        'ID da ocorrência fora do intervalo válido',
      );
    return this.occurrencesService.findById(id);
  }

  /**
   * Serves the stored image of an occurrence (`GET /occurrences/:id/cover`).
   *
   * @param id Numeric occurrence identifier within `[1, 2_147_483_647]`.
   * @returns The raw image bytes with the stored MIME type.
   * @throws {BadRequestException} When `id` is outside `[1, MAX_OCCURRENCE_ID]`.
   * @throws {NotFoundException} When the occurrence has no stored image.
   *
   * **Input assertion (precondition):**
   * - Public HTTP request; `id` is an integer parsed by `ParseIntPipe`.
   *
   * **Output assertion (postcondition):**
   * - Responds with the bytes from `occurrencesService.findCover(id)`,
   *   `Content-Type` equal to the stored MIME type and a public cache header.
   */
  @Get(':id/cover')
  @Header('Cache-Control', 'public, max-age=86400')
  @ApiOperation({summary: 'Consultar imagem da ocorrência'})
  async findCover(@Param('id', ParseIntPipe) id: number) {
    if (id < 1 || id > MAX_OCCURRENCE_ID)
      throw new BadRequestException(
        'ID da ocorrência fora do intervalo válido',
      );
    const image = await this.occurrencesService.findCover(id);
    return new StreamableFile(Buffer.from(image.data), {type: image.mimeType});
  }

  /**
   * Marks an occurrence as validated (`PATCH /occurrences/:id/validate`).
   *
   * @param id Numeric occurrence identifier.
   * @param body Empty validation payload {@link ValidateOccurrenceDto}.
   * @returns Validated occurrence record.
   *
   * **Input assertion (precondition):**
   * - Authenticated user with the `MODERATOR` role (`@Auth('MODERATOR')`).
   * - `id` is a valid integer parsed by `ParseIntPipe`.
   *
   * **Output assertion (postcondition):**
   * - Delegates to `occurrencesService.validate(id)` and returns the
   *   validated occurrence.
   */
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

  /**
   * Marks a validated occurrence as concluded (`PATCH /occurrences/:id/conclude`).
   *
   * @param id Numeric occurrence identifier.
   * @param body Empty validation payload {@link ValidateOccurrenceDto}.
   * @returns Concluded occurrence record.
   *
   * **Input assertion (precondition):**
   * - Authenticated user with the `MODERATOR` role (`@Auth('MODERATOR')`).
   * - `id` is a valid integer parsed by `ParseIntPipe`.
   *
   * **Output assertion (postcondition):**
   * - Delegates to `occurrencesService.conclude(id)` and returns the
   *   concluded occurrence.
   */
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

  /**
   * Registers a new occurrence with optional image upload (`POST /occurrences`).
   *
   * @param dto Occurrence creation payload {@link CreateOccurrenceDto}.
   * @param image Optional uploaded image (`jpeg`, `png`, or `webp`, up to 5 MB).
   * @param request Authenticated HTTP request containing `user.id`.
   * @returns Newly created occurrence record.
   *
   * **Input assertion (precondition):**
   * - Authenticated user (`request.user.id > 0`).
   * - `dto` is a valid {@link CreateOccurrenceDto}.
   * - If `image` is present, its MIME type is in
   *   `['image/jpeg', 'image/png', 'image/webp']` and `size <= 5 * 1024 * 1024`.
   *
   * **Output assertion (postcondition):**
   * - Attaches `image` metadata to `dto.image` when present and delegates
   *   persistence to `occurrencesService.create(dto, request.user.id)`.
   */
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
