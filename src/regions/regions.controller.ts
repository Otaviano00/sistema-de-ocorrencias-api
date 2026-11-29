import {ApiBearerAuth, ApiOperation, ApiQuery, ApiTags} from '@nestjs/swagger';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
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

@ApiTags('regiões')
@Controller('regions')
export class RegionsController {
  constructor(private readonly regionsService: RegionsService) {}

  @Get()
  @ApiOperation({summary: 'Listar regiões'})
  findAll() {
    return this.regionsService.findAll();
  }

  @Get('search')
  @Auth('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({summary: 'Pesquisar regiões no provedor de mapas'})
  @ApiQuery({name: 'q', required: false})
  search(@Query('q') query: string) {
    return this.regionsService.search(query ?? '');
  }

  @Post('check')
  @ApiOperation({summary: 'Verificar atendimento por coordenadas'})
  @ApiBearerAuth()
  @HttpCode(200)
  @Auth()
  check(@Body() dto: VerifyRegionCoordinatesDto) {
    return this.regionsService.verifyCoordinates(dto);
  }

  @Post()
  @Auth('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({summary: 'Ativar região'})
  activate(@Body() dto: ActivateRegionDto) {
    return this.regionsService.activate(dto);
  }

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
