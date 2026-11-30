import {ApiBearerAuth, ApiOperation, ApiTags} from '@nestjs/swagger';
import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
} from '@nestjs/common';
import {Auth} from '../auth/auth.decorator.js';
import {OccurrenceFollowUpsService} from './occurrence-follow-ups.service.js';

type AuthenticatedRequest = {user: {id: number}};

@ApiTags('acompanhamentos')
@ApiBearerAuth()
@Controller('occurrence-follow-ups')
export class OccurrenceFollowUpsController {
  constructor(private readonly service: OccurrenceFollowUpsService) {}

  @Get()
  @ApiOperation({summary: 'Listar ocorrências acompanhadas'})
  @Auth()
  list(@Req() request: AuthenticatedRequest) {
    return this.service.list(request.user.id);
  }

  @Post(':occurrenceId')
  @ApiOperation({summary: 'Acompanhar ocorrência pendente'})
  @Auth()
  follow(
    @Req() request: AuthenticatedRequest,
    @Param('occurrenceId', ParseIntPipe) occurrenceId: number,
  ) {
    return this.service.follow(request.user.id, occurrenceId);
  }

  @Delete(':occurrenceId')
  @ApiOperation({summary: 'Deixar de acompanhar ocorrência'})
  @Auth()
  cancel(
    @Req() request: AuthenticatedRequest,
    @Param('occurrenceId', ParseIntPipe) occurrenceId: number,
  ) {
    return this.service.cancel(request.user.id, occurrenceId);
  }
}
