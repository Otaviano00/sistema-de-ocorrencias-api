import {ApiBearerAuth, ApiOperation, ApiTags} from '@nestjs/swagger';
import {Body, Controller, HttpCode, Post} from '@nestjs/common';
import {Auth} from '../auth/auth.decorator.js';
import {PreflightOccurrenceRegistrationDto} from './dto/preflight-occurrence-registration.dto.js';
import {OccurrenceRegistrationService} from './occurrence-registration.service.js';

/**
 * REST controller for occurrence registration preflight checks
 * (`/occurrence-registration`).
 *
 * **Structural invariant:**
 * - `this.service` references a valid {@link OccurrenceRegistrationService}
 *   instance injected by NestJS.
 * - All endpoints require JWT authentication (`@Auth()`).
 */
@ApiTags('registro-de-ocorrências')
@ApiBearerAuth()
@Controller('occurrence-registration')
export class OccurrenceRegistrationController {
  /**
   * Initializes the occurrence registration controller.
   *
   * @param service Occurrence registration service injected by NestJS.
   *
   * **Input assertion (precondition):**
   * - `service != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.service === service`.
   */
  constructor(private readonly service: OccurrenceRegistrationService) {}

  /**
   * Pre-validates coordinates and category before submitting a new occurrence
   * (`POST /occurrence-registration/preflight`).
   *
   * @param dto Preflight payload validated against
   * {@link PreflightOccurrenceRegistrationDto}.
   * @returns Approved preflight result with resolved `region`, `category`, and
   * `location`.
   *
   * **Input assertion (precondition):**
   * - Authenticated user (`@Auth()`).
   * - `dto` is a valid {@link PreflightOccurrenceRegistrationDto}.
   *
   * **Output assertion (postcondition):**
   * - Returns `service.preflight(dto)` with HTTP 200 when category and region
   *   are active; otherwise propagates the corresponding HTTP exception.
   */
  @Post('preflight')
  @ApiOperation({summary: 'Pré-validar registro de ocorrência'})
  @HttpCode(200)
  @Auth()
  preflight(@Body() dto: PreflightOccurrenceRegistrationDto) {
    return this.service.preflight(dto);
  }
}
