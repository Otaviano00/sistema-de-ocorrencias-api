import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {JwtService} from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import {LoginDto} from './dto/login.dto.js';
import {RegisterDto} from './dto/register.dto.js';
import {PrismaService} from '../prisma/prisma.service.js';

/**
 * Service responsible for user authentication (login) and account registration.
 *
 * **Structural invariant:**
 * - `this.prisma` references a valid {@link PrismaService} instance connected
 *   to the `users` table.
 * - `this.jwt` references a valid {@link JwtService} instance.
 * - Passwords are never stored in plaintext; persisted accounts always store a
 *   bcrypt `passwordHash`.
 */
@Injectable()
export class AuthService {
  /**
   * Initializes the authentication service.
   *
   * @param prisma {@link PrismaService} instance.
   * @param jwt {@link JwtService} instance for signing access tokens.
   *
   * **Input assertion (precondition):**
   * - `prisma != null` and `jwt != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.prisma === prisma` and `this.jwt === jwt`.
   */
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  /**
   * Authenticates a user by email and password and issues a signed JWT.
   *
   * @param dto Login credentials validated against {@link LoginDto}.
   * @returns Promise resolving to `{accessToken}`.
   * @throws {UnauthorizedException} When the email does not exist or the
   * password does not match the stored bcrypt hash.
   *
   * **Input assertion (precondition):**
   * - `dto != null` with valid `dto.email` and `string` `dto.password`.
   *
   * **Output assertion (postcondition):**
   * - If credentials are valid, returns `{accessToken}` signed with claims
   *   `{sub: user.id, role: user.role}`.
   * - Otherwise throws `UnauthorizedException`.
   * - The `users` table is unchanged.
   */
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({where: {email: dto.email}});
    const ok = user && (await bcrypt.compare(dto.password, user.passwordHash));

    if (!user || !ok) throw new UnauthorizedException('Credenciais inválidas');

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      role: user.role,
    });

    return {accessToken};
  }

  /**
   * Registers a new user account, hashes its password, and issues a JWT.
   *
   * @param dto Registration payload validated against {@link RegisterDto}.
   * @returns Promise resolving to `{accessToken, user}` without `passwordHash`.
   * @throws {ConflictException} When `dto.email` is already registered.
   *
   * **Input assertion (precondition):**
   * - `dto != null`, `dto.name.length >= 2`, `dto.email` is a valid email, and
   *   `dto.password.length >= 8`.
   *
   * **Output assertion (postcondition):**
   * - If `dto.email` already exists, throws `ConflictException` without
   *   modifying `users`.
   * - Otherwise persists a new user with `name: dto.name.trim()`,
   *   `email: dto.email`, and bcrypt `passwordHash`, and returns
   *   `{accessToken, user}` where `user` contains `{id, name, email, role}`.
   */
  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: {email: dto.email},
    });
    if (existing) throw new ConflictException('Email já cadastrado');

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        email: dto.email,
        passwordHash,
      },
      select: {id: true, name: true, email: true, role: true},
    });

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      role: user.role,
    });

    return {accessToken, user};
  }
}
