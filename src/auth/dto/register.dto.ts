import {IsEmail, IsString, MinLength} from 'class-validator';

/**
 * Input DTO for registering a new user account.
 *
 * **Structural invariant:**
 * - `name` has at least 2 characters, `email` is a valid email address, and
 *   `password` has at least 8 characters.
 */
export class RegisterDto {
  /**
   * Display name of the new user.
   *
   * **Input assertion (precondition):**
   * - `string` with `name.length >= 2`.
   */
  @IsString() @MinLength(2) name: string;

  /**
   * Unique email address for the new account.
   *
   * **Input assertion (precondition):**
   * - Valid email address string.
   */
  @IsEmail() email: string;

  /**
   * Account password to be hashed before persistence.
   *
   * **Input assertion (precondition):**
   * - `string` with `password.length >= 8`.
   */
  @IsString() @MinLength(8) password: string;
}
