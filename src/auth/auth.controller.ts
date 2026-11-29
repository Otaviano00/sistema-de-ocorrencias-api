import {ApiOperation, ApiTags, ApiUnauthorizedResponse} from '@nestjs/swagger';
import {Body, Controller, Post} from '@nestjs/common';
import {AuthService} from './auth.service.js';
import {LoginDto} from './dto/login.dto.js';

@ApiTags('autenticação')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** Autentica um usuário e retorna seu token de acesso. */
  @Post('login')
  @ApiOperation({summary: 'Autenticar usuário'})
  @ApiUnauthorizedResponse({description: 'Credenciais inválidas'})
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
