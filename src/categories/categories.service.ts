import {Injectable, NotFoundException} from '@nestjs/common';
import {PrismaService} from '../prisma/prisma.service.js';
import {CategoryNameDto} from './dto/category-name.dto.js';

/**
 * Serviço responsável pelas operações de consulta, criação e atualização de
 * categorias de ocorrências no banco de dados.
 *
 * **Assertiva estrutural (invariante):**
 * - `this.prisma` referencia uma instância válida de {@link PrismaService}
 *   conectada à tabela `categories`.
 * - Todo registro persistido em `categories` possui `id` inteiro positivo,
 *   `name` não vazio sem espaços nas extremidades (`name === name.trim()`) e
 *   `isActive` booleano.
 */
@Injectable()
export class CategoriesService {
  /**
   * Inicializa o serviço com o cliente de persistência.
   *
   * @param prisma Instância de {@link PrismaService} injetada pelo NestJS.
   *
   * **Assertiva de entrada:**
   * - `prisma` != `null` e `prisma.category` está disponível.
   *
   * **Assertiva de saída:**
   * - `this.prisma === prisma` e o serviço está pronto para uso.
   */
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Lista todas as categorias cadastradas, ativas ou inativas.
   *
   * @returns Promessa resolvida com a lista completa de categorias ordenadas
   * alfabeticamente por `name` em ordem crescente.
   *
   * **Assertiva de entrada:**
   * - Nenhuma pré-condição específica além das invariantes do serviço.
   *
   * **Assertiva de saída:**
   * - Retorna um array contendo todos os registros de `categories`, ordenados
   *   de forma crescente segundo o campo `name` (`r[i].name <= r[i+1].name`).
   * - O estado da tabela `categories` não é alterado.
   */
  findAll() {
    return this.prisma.category.findMany({orderBy: {name: 'asc'}});
  }

  /**
   * Lista apenas as categorias ativas disponíveis para registro de ocorrências.
   *
   * @returns Promessa resolvida com as categorias cujo campo `isActive` é
   * `true`, ordenadas alfabeticamente por `name`.
   *
   * **Assertiva de entrada:**
   * - Nenhuma pré-condição específica além das invariantes do serviço.
   *
   * **Assertiva de saída:**
   * - Para todo elemento `c` do array retornado, `c.isActive === true`.
   * - Os elementos estão ordenados de forma crescente segundo `name`.
   * - O estado da tabela `categories` não é alterado.
   */
  findAllActive() {
    return this.prisma.category.findMany({
      where: {isActive: true},
      orderBy: {name: 'asc'},
    });
  }

  /**
   * Busca uma categoria pelo seu identificador único.
   *
   * @param id Identificador numérico da categoria.
   * @returns Promessa resolvida com a categoria encontrada ou `null` caso não
   * exista registro com o `id` informado.
   *
   * **Assertiva de entrada:**
   * - `id` é um número inteiro positivo (`Number.isInteger(id) && id > 0`).
   *
   * **Assertiva de saída:**
   * - Se existir registro em `categories` com `c.id === id`, retorna esse
   *   registro; caso contrário, retorna `null`.
   * - O estado da tabela `categories` não é alterado.
   */
  findActiveById(id: number) {
    return this.prisma.category.findUnique({where: {id}});
  }

  /**
   * Cria uma nova categoria ativa com o nome normalizado.
   *
   * @param dto Objeto contendo o nome da categoria a ser criada.
   * @returns Promessa resolvida com o registro da categoria recém-criada.
   *
   * **Assertiva de entrada:**
   * - `dto` != `null` e `dto.name` é uma `string` tal que
   *   `1 <= dto.name.trim().length <= 100`.
   *
   * **Assertiva de saída:**
   * - Um novo registro `c` é persistido em `categories` com
   *   `c.name === dto.name.trim()`, `c.isActive === true` e `c.id > 0`.
   * - O número total de registros em `categories` aumenta em 1.
   * - Retorna o registro criado `c`.
   */
  create(dto: CategoryNameDto) {
    return this.prisma.category.create({
      data: {name: dto.name.trim(), isActive: true},
    });
  }

  /**
   * Atualiza o nome de uma categoria existente, preservando seu estado
   * `isActive`.
   *
   * @param id Identificador numérico da categoria a ser atualizada.
   * @param dto Objeto contendo o novo nome da categoria.
   * @returns Promessa resolvida com o registro atualizado da categoria.
   * @throws {NotFoundException} Quando não existe categoria com o `id`
   * informado (código Prisma `P2025`).
   *
   * **Assertiva de entrada:**
   * - `id` é um número inteiro positivo (`Number.isInteger(id) && id > 0`).
   * - `dto` != `null` e `dto.name` é uma `string` tal que
   *   `1 <= dto.name.trim().length <= 100`.
   *
   * **Assertiva de saída:**
   * - Se existir registro `c` em `categories` com `c.id === id`:
   *   `c.name` passa a ser `dto.name.trim()`, `c.isActive` permanece inalterado
   *   e retorna o registro atualizado.
   * - Se não existir registro com `id` (`P2025`): lança `NotFoundException` e
   *   a tabela `categories` não é alterada.
   * - Se ocorrer qualquer outro erro de persistência: propaga o erro original
   *   sem concluir a atualização.
   */
  async update(id: number, dto: CategoryNameDto) {
    try {
      return await this.prisma.category.update({
        where: {id},
        data: {name: dto.name.trim()},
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
