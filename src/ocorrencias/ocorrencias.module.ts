import {Module} from '@nestjs/common';
import {PrismaModule} from '../prisma/prisma.module.js';
import {OcorrenciasController} from './ocorrencias.controller.js';
import {OcorrenciasService} from './ocorrencias.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [OcorrenciasController],
  providers: [OcorrenciasService],
})
export class OcorrenciasModule {}
