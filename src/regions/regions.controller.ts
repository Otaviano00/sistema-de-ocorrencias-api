import {
  ApiBadGatewayResponse,
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  HttpException,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import {Auth} from '../auth/auth.decorator.js';
import {
  ActivateRegionDto,
  UpdateRegionDto,
  VerifyRegionCoordinatesDto,
} from './dto/region.dto.js';
import {RegionsService} from './regions.service.js';

/**
 * REST controller for region endpoints (`/regions`).
 *
 * **Structural invariant:**
 * - `this.regionsService` references a valid {@link RegionsService} instance
 *   injected by the NestJS container.
 * - Administrative endpoints (`GET /regions/search`, `POST /regions`,
 *   `PATCH /regions/:id`) require JWT authentication and the `ADMIN` role.
 */
@ApiTags('regiões')
@Controller('regions')
export class RegionsController {
  /**
   * Initializes the regions controller.
   *
   * @param regionsService Regions service injected by NestJS.
   *
   * **Input assertion (precondition):**
   * - `regionsService != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.regionsService === regionsService`.
   */
  constructor(private readonly regionsService: RegionsService) {}

  /**
   * Lists all registered regions (`GET /regions`).
   *
   * @returns Complete list of regions ordered by name.
   *
   * **Input assertion (precondition):**
   * - HTTP `GET /regions` request (public endpoint, no authentication required).
   *
   * **Output assertion (postcondition):**
   * - Returns the result of `regionsService.findAll()`, with no side effects.
   */
  @Get()
  @ApiOperation({summary: 'Listar regiões'})
  findAll() {
    return this.regionsService.findAll();
  }

  /**
   * Searches candidate regions in the external map provider
   * (`GET /regions/search`).
   *
   * @param query Text search term passed via the `q` query parameter.
   * @returns List of candidate regions returned by the map provider.
   * @throws {BadRequestException} When `query` has fewer than 3 characters
   * after trimming.
   *
   * **Input assertion (precondition):**
   * - Authenticated user with the `ADMIN` role (`@Auth('ADMIN')`).
   * - `query` (optional in the URL, defaulting to `''`) must contain at least
   *   3 non-whitespace characters after `trim()`.
   *
   * **Output assertion (postcondition):**
   * - If `query` is valid, returns the results of `regionsService.search`.
   * - If `query` is too short, propagates `BadRequestException` (HTTP 400).
   */
  @Get('search')
  @Auth('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({summary: 'Pesquisar regiões no provedor de mapas'})
  @ApiQuery({name: 'q', required: false})
  search(@Query('q') query: string) {
    return this.regionsService.search(query ?? '');
  }

  /**
   * Checks whether a coordinate pair belongs to an active supported region
   * (`POST /regions/check`).
   *
   * @param dto Geographic coordinates validated against
   * {@link VerifyRegionCoordinatesDto}.
   * @returns Positive verification result containing the matched region and
   * resolved location.
   * @throws {HttpException} With status `502 Bad Gateway` when
   * `result.reason === 'EXTERNAL_FAILURE'`, or `422 Unprocessable Entity` for
   * all other rejection reasons.
   *
   * **Input assertion (precondition):**
   * - User authenticated with a valid JWT token (`@Auth()`).
   * - `dto` contains `latitude` in `[-90, 90]` and `longitude` in `[-180, 180]`.
   *
   * **Output assertion (postcondition):**
   * - If `result.allowed === true`, returns `result` with HTTP 200.
   * - If `result.allowed === false` and `result.reason === 'EXTERNAL_FAILURE'`,
   *   throws `HttpException(result, 502)`.
   * - If `result.allowed === false` for any other reason, throws
   *   `HttpException(result, 422)`.
   */
  @Post('check')
  @ApiOperation({summary: 'Verificar atendimento por coordenadas'})
  @ApiBearerAuth()
  @ApiUnprocessableEntityResponse({
    description: 'Coordenadas processadas, mas cadastro não permitido.',
  })
  @ApiBadGatewayResponse({description: 'Serviço de mapas indisponível.'})
  @HttpCode(200)
  @Auth()
  async check(@Body() dto: VerifyRegionCoordinatesDto) {
    const result = await this.regionsService.verifyCoordinates(dto);
    if (result.allowed) return result;

    throw new HttpException(
      result,
      result.reason === 'EXTERNAL_FAILURE'
        ? HttpStatus.BAD_GATEWAY
        : HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }

  /**
   * Activates or registers an active geographic region (`POST /regions`).
   *
   * @param dto Region payload validated against {@link ActivateRegionDto}.
   * @returns Created or reactivated region persisted in the database.
   *
   * **Input assertion (precondition):**
   * - Authenticated user with the `ADMIN` role (`@Auth('ADMIN')`).
   * - `dto` validated as a valid {@link ActivateRegionDto}.
   *
   * **Output assertion (postcondition):**
   * - Delegates activation to `regionsService.activate(dto)` and returns the
   *   persisted region with `isActive === true`.
   */
  @Post()
  @Auth('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({summary: 'Ativar região'})
  activate(@Body() dto: ActivateRegionDto) {
    return this.regionsService.activate(dto);
  }

  /**
   * Updates the activation status of an existing region (`PATCH /regions/:id`).
   *
   * @param id Numeric region identifier extracted from the route.
   * @param dto Request body containing the new `isActive` status.
   * @returns Updated region record.
   * @throws {NotFoundException} When no region exists with the given `id`.
   *
   * **Input assertion (precondition):**
   * - Authenticated user with the `ADMIN` role (`@Auth('ADMIN')`).
   * - `id` is a valid integer parsed by `ParseIntPipe`.
   * - `dto` validated as a valid {@link UpdateRegionDto}.
   *
   * **Output assertion (postcondition):**
   * - If `dto.isActive === true`, calls `regionsService.activateExisting(id)`;
   *   otherwise calls `regionsService.deactivate(id)`.
   * - If the region exists, returns the updated record; otherwise propagates
   *   `NotFoundException` (HTTP 404).
   */
  @Patch(':id')
  @Auth('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({summary: 'Alterar status da região'})
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRegionDto,
  ) {
    return dto.isActive
      ? this.regionsService.activateExisting(id)
      : this.regionsService.deactivate(id);
  }
}
