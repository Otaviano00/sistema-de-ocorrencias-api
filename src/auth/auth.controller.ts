import {Body, Controller, Post} from '@nestjs/common';
import {AuthService} from './auth.service.js';
import {LoginDto} from './dto/login.dto.js';
import {RegisterDto} from './dto/register.dto.js';

/**
 * REST controller for authentication endpoints (`/auth`).
 *
 * **Structural invariant:**
 * - `this.authService` references a valid {@link AuthService} instance
 *   injected by NestJS.
 */
@Controller('auth')
export class AuthController {
  /**
   * Initializes the authentication controller.
   *
   * @param authService Authentication service injected by NestJS.
   *
   * **Input assertion (precondition):**
   * - `authService != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.authService === authService`.
   */
  constructor(private readonly authService: AuthService) {}

  /**
   * Authenticates an existing user (`POST /auth/login`).
   *
   * @param dto Credentials validated against {@link LoginDto}.
   * @returns Object containing the signed `accessToken`.
   * @throws {UnauthorizedException} When credentials are invalid.
   *
   * **Input assertion (precondition):**
   * - `dto` is a valid {@link LoginDto}.
   *
   * **Output assertion (postcondition):**
   * - Returns `{accessToken}` on valid credentials or propagates
   *   `UnauthorizedException` (HTTP 401).
   */
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  /**
   * Registers a new user account (`POST /auth/register`).
   *
   * @param dto Registration data validated against {@link RegisterDto}.
   * @returns Object containing `{accessToken, user}`.
   * @throws {ConflictException} When the email is already registered.
   *
   * **Input assertion (precondition):**
   * - `dto` is a valid {@link RegisterDto}.
   *
   * **Output assertion (postcondition):**
   * - Returns `{accessToken, user}` on success or propagates
   *   `ConflictException` (HTTP 409) if the email already exists.
   */
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }
}
