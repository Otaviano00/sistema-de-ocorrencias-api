import {ApiBearerAuth, ApiOperation, ApiTags} from '@nestjs/swagger';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {Auth} from '../auth/auth.decorator.js';
import {CategoriesService} from './categories.service.js';
import {CategoryNameDto, UpdateCategoryDto} from './dto/category-name.dto.js';

@ApiTags('categorias')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({summary: 'Listar categorias'})
  findAll() {
    return this.categoriesService.findAll();
  }

  @Get('active')
  @Auth()
  @ApiBearerAuth()
  @ApiOperation({summary: 'Listar categorias ativas'})
  findAllActive() {
    return this.categoriesService.findAllActive();
  }

  @Post()
  @Auth('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({summary: 'Criar categoria'})
  create(@Body() dto: CategoryNameDto) {
    return this.categoriesService.create(dto);
  }

  @Patch(':id')
  @Auth('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({summary: 'Atualizar categoria'})
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, dto);
  }
}
