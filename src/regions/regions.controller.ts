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
