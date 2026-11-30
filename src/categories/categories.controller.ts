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
import {CategoryNameDto} from './dto/category-name.dto.js';

/**
 * Controlador REST responsável pelos endpoints de categorias (`/categories`).
 *
 * **Assertiva estrutural (invariante):**
 * - `this.categoriesService` referencia uma instância válida de
 *   {@link CategoriesService} injetada pelo container do NestJS.
 * - Endpoints administrativos (`POST /categories` e `PATCH /categories/:id`)
 *   exigem autenticação JWT e papel `ADMIN`.
 */
@ApiTags('categorias')
@Controller('categories')
export class CategoriesController {
  /**
   * Inicializa o controlador de categorias.
   *
   * @param categoriesService Serviço de categorias injetado pelo NestJS.
   *
   * **Assertiva de entrada:**
   * - `categoriesService` != `null`.
   *
   * **Assertiva de saída:**
   * - `this.categoriesService === categoriesService`.
   */
  constructor(private readonly categoriesService: CategoriesService) {}

  /**
   * Lista todas as categorias cadastradas (endpoint público `GET /categories`).
   *
   * @returns Lista completa de categorias ordenadas por nome.
   *
   * **Assertiva de entrada:**
   * - Requisição HTTP `GET /categories` (não requer autenticação).
   *
   * **Assertiva de saída:**
   * - Retorna exatamente o resultado de `categoriesService.findAll()`, sem
   *   efeitos colaterais.
   */
  @Get()
  @ApiOperation({summary: 'Listar categorias'})
  findAll() {
    return this.categoriesService.findAll();
  }

  /**
   * Lista apenas as categorias ativas (`GET /categories/active`).
   *
   * @returns Lista de categorias ativas ordenadas por nome.
   *
   * **Assertiva de entrada:**
   * - Requisição HTTP `GET /categories/active` com usuário autenticado via
   *   token JWT válido (`@Auth()`).
   *
   * **Assertiva de saída:**
   * - Retorna o resultado de `categoriesService.findAllActive()`, contendo
   *   apenas categorias com `isActive === true`.
   */
  @Get('active')
  @Auth()
  @ApiBearerAuth()
  @ApiOperation({summary: 'Listar categorias ativas'})
  findAllActive() {
    return this.categoriesService.findAllActive();
  }

  /**
   * Cria uma nova categoria ativa (`POST /categories`).
   *
   * @param dto Corpo da requisição validado conforme {@link CategoryNameDto}.
   * @returns Categoria criada e persistida no banco de dados.
   *
   * **Assertiva de entrada:**
   * - Usuário autenticado com papel `ADMIN` (`@Auth('ADMIN')`).
   * - `dto` validado como {@link CategoryNameDto} válido.
   *
   * **Assertiva de saída:**
   * - Delega a criação a `categoriesService.create(dto)` e retorna a nova
   *   categoria ativa com `name === dto.name.trim()`.
   */
  @Post()
  @Auth('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({summary: 'Criar categoria'})
  create(@Body() dto: CategoryNameDto) {
    return this.categoriesService.create(dto);
  }

  /**
   * Atualiza o nome de uma categoria existente (`PATCH /categories/:id`).
   *
   * @param id Identificador numérico da categoria extraído da rota.
   * @param dto Corpo da requisição validado conforme {@link CategoryNameDto}.
   * @returns Categoria atualizada.
   * @throws {NotFoundException} Quando a categoria com `id` não existe.
   *
   * **Assertiva de entrada:**
   * - Usuário autenticado com papel `ADMIN` (`@Auth('ADMIN')`).
   * - `id` é um inteiro válido convertido por `ParseIntPipe`.
   * - `dto` validado como {@link CategoryNameDto} válido.
   *
   * **Assertiva de saída:**
   * - Se a categoria existir, retorna o registro atualizado por
   *   `categoriesService.update(id, dto)`; caso contrário, propaga
   *   `NotFoundException` (HTTP 404).
   */
  @Patch(':id')
  @Auth('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({summary: 'Atualizar categoria'})
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: CategoryNameDto) {
    return this.categoriesService.update(id, dto);
  }
}
