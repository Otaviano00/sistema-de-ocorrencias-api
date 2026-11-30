import {Module} from '@nestjs/common';
import {PrismaModule} from '../prisma/prisma.module.js';
import {CategoriesController} from './categories.controller.js';
import {CategoriesService} from './categories.service.js';

/**
 * Módulo responsável pelo gerenciamento de categorias de ocorrências.
 *
 * Encapsula o controlador HTTP, o serviço de regras de negócio e o DTO de
 * validação, exportando {@link CategoriesService} para uso em outros módulos
 * (como o registro e a filtragem de ocorrências).
 *
 * **Assertiva estrutural (invariante):**
 * - O módulo depende de `PrismaModule` para persistência e garante que todas
 *   as operações sobre categorias mantenham `id > 0`, `name` normalizado e
 *   `isActive` booleano no banco de dados.
 */
@Module({
  imports: [PrismaModule],
  controllers: [CategoriesController],
  providers: [CategoriesService],
  exports: [CategoriesService],
})
export class CategoriesModule {}
