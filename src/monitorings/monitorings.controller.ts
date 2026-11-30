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

@ApiTags('monitoramentos')
@ApiBearerAuth()
@Controller('monitorings')
export class MonitoringsController {
  constructor(private readonly monitoringsService: MonitoringsService) {}

  @Get()
  @ApiOperation({summary: 'Listar monitoramentos do usuário'})
  @Auth()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.monitoringsService.findAllByUser(request.user.id);
  }

  @Get(':id')
  @ApiOperation({summary: 'Consultar monitoramento do usuário'})
  @Auth()
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.monitoringsService.findOneByUser(request.user.id, id);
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

  @Post()
  @ApiOperation({summary: 'Criar monitoramento'})
  @Auth()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateMonitoringDto,
  ) {
    return this.monitoringsService.create(request.user.id, dto);
  }
}
