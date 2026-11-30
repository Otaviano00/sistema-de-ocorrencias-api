import {Module} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {JwtModule} from '@nestjs/jwt';
import {AuthController} from './auth.controller.js';
import {AuthService} from './auth.service.js';
import {PrismaModule} from '../prisma/prisma.module.js';
import {JwtStrategy} from './jwt.strategy.js';

/**
 * Module responsible for user authentication, registration, and JWT-based
 * access control.
 *
 * Configures `JwtModule` asynchronously using `ConfigService` (`JWT_SECRET`,
 * 15-day token expiration) and registers {@link AuthController},
 * {@link AuthService}, and {@link JwtStrategy}.
 *
 * **Structural invariant:**
 * - All JWT tokens issued and validated by this module share the same secret
 *   resolved from `JWT_SECRET` (defaulting to `'jwt-secret'`).
 */
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET', 'jwt-secret'),
        signOptions: {expiresIn: '15d'},
      }),
    }),
    PrismaModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
})
export class AuthModule {}
