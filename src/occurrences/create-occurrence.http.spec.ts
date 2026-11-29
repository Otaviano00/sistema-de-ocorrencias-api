import {
  CanActivate,
  ExecutionContext,
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import {Test} from '@nestjs/testing';
import request from 'supertest';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {AuthGuard} from '@nestjs/passport';
import {RolesGuard} from '../auth/guard/roles.guard.js';
import {OccurrencesController} from './occurrences.controller.js';
import {OccurrencesService} from './occurrences.service.js';

class JwtTestGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    if (!req.headers.authorization)
      throw new UnauthorizedException('Unauthorized');
    req.user = {id: 10, role: 'CITIZEN'};
    return true;
  }
}

const payload = {
  title: 'Buraco na via',
  description: 'Próximo ao semáforo.',
  latitude: -15.763,
  longitude: -47.878,
  categoryId: 2,
};

describe('POST /occurrences', () => {
  let app: INestApplication;
  const service = {create: vi.fn(), findAll: vi.fn(), findById: vi.fn()};

  beforeEach(async () => {
    vi.clearAllMocks();
    service.create.mockResolvedValue({id: 9, status: 'PENDING'});
    const module = await Test.createTestingModule({
      controllers: [OccurrencesController],
      providers: [RolesGuard, {provide: OccurrencesService, useValue: service}],
    })
      .overrideGuard(AuthGuard('jwt'))
      .useClass(JwtTestGuard)
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });
  afterEach(async () => app.close());

  it('requires authentication and a key is unnecessary', async () => {
    await request(app.getHttpServer())
      .post('/occurrences')
      .send(payload)
      .expect(401);
    expect(service.create).not.toHaveBeenCalled();
  });

  it('associates an authenticated author without requiring a key', async () => {
    await request(app.getHttpServer())
      .post('/occurrences')
      .set('Authorization', 'Bearer citizen')
      .send(payload)
      .expect(201, {id: 9, status: 'PENDING'});
    expect(service.create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining(payload),
      10,
    );
  });
});
