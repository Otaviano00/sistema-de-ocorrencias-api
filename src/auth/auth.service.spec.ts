import {ConflictException, UnauthorizedException} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {AuthService} from './auth.service.js';
import {PrismaService} from '../prisma/prisma.service.js';
import {JwtService} from '@nestjs/jwt';

vi.mock('bcrypt');

describe('AuthService', () => {
  const prisma = {user: {create: vi.fn(), findUnique: vi.fn()}};
  const jwt = {signAsync: vi.fn()};
  let service: AuthService;

  beforeEach(() => {
    vi.resetAllMocks();
    service = new AuthService(
      prisma as unknown as PrismaService,
      jwt as unknown as JwtService,
    );
  });

  describe('login', () => {
    const dto = {email: 'ana@gmail.com', password: '12345678'};
    const user = {id: 1, role: 'CITIZEN', passwordHash: 'HASH'};

    it('returns an accessToken with sub and role', async () => {
      prisma.user.findUnique.mockResolvedValue(user);
      vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
      jwt.signAsync.mockResolvedValue('TOKEN');

      await expect(service.login(dto)).resolves.toEqual({accessToken: 'TOKEN'});
      expect(jwt.signAsync).toHaveBeenCalledWith({sub: 1, role: 'CITIZEN'});
    });

    it('rejects non-existent email', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.login(dto)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('rejects incorrect password', async () => {
      prisma.user.findUnique.mockResolvedValue(user);
      vi.mocked(bcrypt.compare).mockResolvedValue(false as never);
      await expect(service.login(dto)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });
  });
  describe('register', () => {
    const dto = {name: 'Ana', email: 'ana@gmail.com', password: '12345678'};

    const createdUser = {
      id: 1,
      name: 'Ana',
      email: 'ana@gmail.com',
      role: 'CITIZEN',
    };

    it('creates the user, hashes the password and returns token + user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue(createdUser);
      vi.mocked(bcrypt.hash).mockResolvedValue('HASH' as never);
      jwt.signAsync.mockResolvedValue('TOKEN');

      await expect(service.register(dto)).resolves.toEqual({
        accessToken: 'TOKEN',
        user: createdUser,
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('12345678', 10);
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          name: 'Ana',
          email: 'ana@gmail.com',
          passwordHash: 'HASH',
        },
        select: {id: true, name: true, email: true, role: true},
      });
      expect(jwt.signAsync).toHaveBeenCalledWith({sub: 1, role: 'CITIZEN'});
    });

    it('rejects an already registered email', async () => {
      prisma.user.findUnique.mockResolvedValue({id: 1});

      await expect(service.register(dto)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });
});
