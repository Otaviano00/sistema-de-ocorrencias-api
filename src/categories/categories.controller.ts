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

/**
 * REST controller for category endpoints (`/categories`).
 *
 * **Structural invariant:**
 * - `this.categoriesService` references a valid {@link CategoriesService}
 *   instance injected by the NestJS container.
 * - Administrative endpoints (`POST /categories` and `PATCH /categories/:id`)
 *   require JWT authentication and the `ADMIN` role.
 */
@ApiTags('categorias')
@Controller('categories')
export class CategoriesController {
  /**
   * Initializes the categories controller.
   *
   * @param categoriesService Categories service injected by NestJS.
   *
   * **Input assertion (precondition):**
   * - `categoriesService != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.categoriesService === categoriesService`.
   */
  constructor(private readonly categoriesService: CategoriesService) {}

  /**
   * Lists all registered categories (public endpoint `GET /categories`).
   *
   * @returns Complete list of categories ordered by name.
   *
   * **Input assertion (precondition):**
   * - HTTP `GET /categories` request (no authentication required).
   *
   * **Output assertion (postcondition):**
   * - Returns the exact result of `categoriesService.findAll()`, with no side
   *   effects.
   */
  @Get()
  @ApiOperation({summary: 'Listar categorias'})
  findAll() {
    return this.categoriesService.findAll();
  }

  /**
   * Lists only active categories (`GET /categories/active`).
   *
   * @returns List of active categories ordered by name.
   *
   * **Input assertion (precondition):**
   * - HTTP `GET /categories/active` request from a user authenticated with a
   *   valid JWT token (`@Auth()`).
   *
   * **Output assertion (postcondition):**
   * - Returns the result of `categoriesService.findAllActive()`, containing
   *   only categories with `isActive === true`.
   */
  @Get('active')
  @Auth()
  @ApiBearerAuth()
  @ApiOperation({summary: 'Listar categorias ativas'})
  findAllActive() {
    return this.categoriesService.findAllActive();
  }

  /**
   * Creates a new active category (`POST /categories`).
   *
   * @param dto Request body validated against {@link CategoryNameDto}.
   * @returns Newly created and persisted category.
   *
   * **Input assertion (precondition):**
   * - Authenticated user with the `ADMIN` role (`@Auth('ADMIN')`).
   * - `dto` validated as a valid {@link CategoryNameDto}.
   *
   * **Output assertion (postcondition):**
   * - Delegates creation to `categoriesService.create(dto)` and returns the
   *   new active category with `name === dto.name.trim()`.
   */
  @Post()
  @Auth('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({summary: 'Criar categoria'})
  create(@Body() dto: CategoryNameDto) {
    return this.categoriesService.create(dto);
  }

  /**
   * Updates the name of an existing category (`PATCH /categories/:id`).
   *
   * @param id Numeric category identifier extracted from the route.
   * @param dto Request body validated against {@link CategoryNameDto}.
   * @returns Updated category record.
   * @throws {NotFoundException} When no category exists with the given `id`.
   *
   * **Input assertion (precondition):**
   * - Authenticated user with the `ADMIN` role (`@Auth('ADMIN')`).
   * - `id` is a valid integer parsed by `ParseIntPipe`.
   * - `dto` validated as a valid {@link CategoryNameDto}.
   *
   * **Output assertion (postcondition):**
   * - If the category exists, returns the record updated by
   *   `categoriesService.update(id, dto)`; otherwise propagates
   *   `NotFoundException` (HTTP 404).
   */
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
