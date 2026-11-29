import {Injectable, NotFoundException} from '@nestjs/common';
import {PrismaService} from '../prisma/prisma.service.js';

@Injectable()
export class OccurrencesService {
  constructor(private readonly prismaService: PrismaService) {}

  findAll() {
    return this.prismaService.occurrence.findMany({
      select: {id: true, latitude: true, longitude: true, status: true},
    });
  }

  async findById(id: number) {
    const occurrence = await this.prismaService.occurrence.findUnique({
      where: {id},
      select: {
        id: true,
        description: true,
        category: {select: {name: true}},
        region: {select: {name: true}},
        latitude: true,
        longitude: true,
        status: true,
        cover: true,
      },
    });

    if (!occurrence) throw new NotFoundException('Ocorrência não encontrada');

    return {
      id: occurrence.id,
      description: occurrence.description,
      category: occurrence.category.name,
      region: occurrence.region.name,
      latitude: occurrence.latitude,
      longitude: occurrence.longitude,
      status: occurrence.status,
      cover: occurrence.cover,
    };
  }
}
