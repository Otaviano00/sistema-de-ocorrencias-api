import {ApiProperty} from '@nestjs/swagger';
import {IsEmail, IsString} from 'class-validator';

/**
 * Input DTO for user authentication via email and password.
 *
 * **Structural invariant:**
 * - `email` is a syntactically valid email address and `password` is a
 *   `string`.
 */
export class LoginDto {
  /**
   * Registered email address of the user.
   *
   * **Input assertion (precondition):**
   * - Must be a valid email format.
   */
  @ApiProperty({example: 'usuario@example.com'})
  @IsEmail()
  email: string;

  /**
   * Plaintext password provided for credential verification.
   *
   * **Input assertion (precondition):**
   * - Must be a `string`.
   */
  @ApiProperty({example: 'senha-segura'})
  @IsString()
  password: string;
}
