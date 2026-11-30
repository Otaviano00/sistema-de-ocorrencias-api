import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {PrismaService} from '../prisma/prisma.service.js';
import {CategoryNameDto, UpdateCategoryDto} from './dto/category-name.dto.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.category.findMany({orderBy: {name: 'asc'}});
  }

  findAllActive() {
    return this.prisma.category.findMany({
      where: {isActive: true},
      orderBy: {name: 'asc'},
    });
  }

  findActiveById(id: number) {
    return this.prisma.category.findUnique({where: {id}});
  }

  create(dto: CategoryNameDto) {
    return this.prisma.category.create({
      data: {name: dto.name.trim(), isActive: true},
    });
  }

  async update(id: number, dto: UpdateCategoryDto) {
    if (dto.name === undefined && dto.isActive === undefined) {
      throw new BadRequestException('Informe o nome ou o estado da categoria.');
    }
    try {
      return await this.prisma.category.update({
        where: {id},
        data: {
          ...(dto.name !== undefined ? {name: dto.name.trim()} : {}),
          ...(dto.isActive !== undefined ? {isActive: dto.isActive} : {}),
        },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Categoria não encontrada.');
      }
      throw error;
    }
  }
}
