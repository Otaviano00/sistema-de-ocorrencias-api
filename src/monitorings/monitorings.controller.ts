import {ApiBearerAuth, ApiOperation, ApiTags} from '@nestjs/swagger';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
} from '@nestjs/common';
import {Auth} from '../auth/auth.decorator.js';
import {CreateMonitoringDto} from './dto/create-monitoring.dto.js';
import {MonitoringsService} from './monitorings.service.js';

type AuthenticatedRequest = {user: {id: number}};

/**
 * REST controller for user monitoring endpoints (`/monitorings`).
 *
 * **Structural invariant:**
 * - `this.monitoringsService` references a valid {@link MonitoringsService}
 *   instance injected by NestJS.
 * - All endpoints require JWT authentication (`@Auth()`), scoping reads and
 *   writes to `request.user.id`.
 */
@ApiTags('monitoramentos')
@ApiBearerAuth()
@Controller('monitorings')
export class MonitoringsController {
  /**
   * Initializes the monitorings controller.
   *
   * @param monitoringsService Monitorings service injected by NestJS.
   *
   * **Input assertion (precondition):**
   * - `monitoringsService != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.monitoringsService === monitoringsService`.
   */
  constructor(private readonly monitoringsService: MonitoringsService) {}

  /**
   * Lists all active monitorings belonging to the authenticated user
   * (`GET /monitorings`).
   *
   * @param request Authenticated HTTP request containing `user.id`.
   * @returns List of active monitorings owned by the user.
   *
   * **Input assertion (precondition):**
   * - Authenticated user (`request.user.id > 0`).
   *
   * **Output assertion (postcondition):**
   * - Returns the result of `monitoringsService.findAllByUser(request.user.id)`,
   *   with no side effects.
   */
  @Get()
  @ApiOperation({summary: 'Listar monitoramentos do usuário'})
  @Auth()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.monitoringsService.findAllByUser(request.user.id);
  }

  /**
   * Retrieves a single monitoring owned by the authenticated user
   * (`GET /monitorings/:id`).
   *
   * @param request Authenticated HTTP request containing `user.id`.
   * @param id Numeric identifier of the monitoring.
   * @returns The requested monitoring record.
   * @throws {NotFoundException} When the monitoring does not exist.
   * @throws {ForbiddenException} When the monitoring belongs to another user.
   *
   * **Input assertion (precondition):**
   * - Authenticated user (`request.user.id > 0`).
   * - `id` is a valid integer parsed by `ParseIntPipe`.
   *
   * **Output assertion (postcondition):**
   * - Returns the monitoring if it exists and `monitoring.userId === request.user.id`;
   *   otherwise propagates `NotFoundException` (404) or `ForbiddenException` (403).
   */
  @Get(':id')
  @ApiOperation({summary: 'Consultar monitoramento do usuário'})
  @Auth()
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.monitoringsService.findOneByUser(request.user.id, id);
  }

  /**
   * Creates a new monitoring subscription for the authenticated user
   * (`POST /monitorings`).
   *
   * @param request Authenticated HTTP request containing `user.id`.
   * @param dto Monitoring criteria validated against
   * {@link CreateMonitoringDto}.
   * @returns Newly created monitoring record.
   *
   * **Input assertion (precondition):**
   * - Authenticated user (`request.user.id > 0`).
   * - `dto` is a valid {@link CreateMonitoringDto} with at least one criterion.
   *
   * **Output assertion (postcondition):**
   * - Delegates creation to `monitoringsService.create(request.user.id, dto)`
   *   and returns the persisted active monitoring.
   */

  @Post()
  @ApiOperation({summary: 'Criar monitoramento'})
  @Auth()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateMonitoringDto,
  ) {
    return this.monitoringsService.create(request.user.id, dto);
  }

  @Delete(':id')
  @ApiOperation({summary: 'Cancelar monitoramento'})
  @Auth()
  cancel(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.monitoringsService.cancel(request.user.id, id);
  }
}
