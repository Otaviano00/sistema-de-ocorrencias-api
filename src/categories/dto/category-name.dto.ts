import {ApiProperty} from '@nestjs/swagger';
import {Transform} from 'class-transformer';
import {IsNotEmpty, IsString, MaxLength} from 'class-validator';

/**
 * DTO de entrada para criação e atualização do nome de uma categoria.
 *
 * **Assertiva estrutural (invariante):**
 * - Após a transformação e validação pelo `ValidationPipe`, `name` é uma
 *   `string` sem espaços nas extremidades (`name === name.trim()`), não vazia
 *   (`name.length >= 1`) e com no máximo 100 caracteres (`name.length <= 100`).
 */
export class CategoryNameDto {
  /**
   * Nome legível da categoria de ocorrência.
   *
   * **Assertiva de entrada:**
   * - Deve ser uma `string` não vazia após remoção de espaços nas bordas,
   *   com comprimento entre 1 e 100 caracteres.
   */
  @ApiProperty({example: 'Iluminação pública', maxLength: 100})
  @Transform(({value}: {value: unknown}) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;
}
