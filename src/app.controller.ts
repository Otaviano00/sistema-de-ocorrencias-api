import {ApiOkResponse, ApiOperation, ApiTags} from '@nestjs/swagger';
import {Controller, Get} from '@nestjs/common';
import {AppService} from './app.service.js';

@ApiTags('sistema')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  /** Retorna a confirmação de disponibilidade da API. */
  @Get()
  @ApiOperation({summary: 'Verificar disponibilidade da API'})
  @ApiOkResponse({description: 'API disponível'})
  getHello(): string {
    return this.appService.getHello();
  }
}
