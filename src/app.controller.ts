import {ApiOkResponse, ApiOperation, ApiTags} from '@nestjs/swagger';
import {Controller, Get} from '@nestjs/common';
import {AppService} from './app.service.js';

/**
 * Root HTTP controller exposing the API health/availability endpoint (`/`).
 *
 * **Structural invariant:**
 * - `this.appService` references a valid {@link AppService} instance.
 */
@ApiTags('sistema')
@Controller()
export class AppController {
  /**
   * Initializes the root controller.
   *
   * @param appService Application service injected by NestJS.
   *
   * **Input assertion (precondition):**
   * - `appService != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.appService === appService`.
   */
  constructor(private readonly appService: AppService) {}

  /**
   * Returns the API availability confirmation (`GET /`).
   *
   * @returns Greeting string confirming the API is reachable.
   *
   * **Output assertion (postcondition):**
   * - Returns `appService.getHello()` without side effects.
   */
  @Get()
  @ApiOperation({summary: 'Verificar disponibilidade da API'})
  @ApiOkResponse({description: 'API disponível'})
  getHello(): string {
    return this.appService.getHello();
  }
}
