import {
  CanActivate,
  ExecutionContext,
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import {AuthGuard} from '@nestjs/passport';
import {Test} from '@nestjs/testing';
import request from 'supertest';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {RolesGuard} from '../auth/guard/roles.guard.js';
import {OccurrencesController} from './occurrences.controller.js';
import {OccurrencesService} from './occurrences.service.js';

class JwtTestGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    if (!req.headers.authorization) throw new UnauthorizedException();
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

  it('requires authentication', async () => {
    await request(app.getHttpServer())
      .post('/occurrences')
      .set('Idempotency-Key', 'request-1')
      .send(payload)
      .expect(401);
    expect(service.create).not.toHaveBeenCalled();
  });

  it.each([undefined, '', 'x'.repeat(129)])(
    'requires a valid key',
    async key => {
      const call = request(app.getHttpServer())
        .post('/occurrences')
        .set('Authorization', 'Bearer citizen')
        .send(payload);
      if (key !== undefined) call.set('Idempotency-Key', key);
      await call.expect(400);
    },
  );

  it('creates with req.user.id and returns 201', async () => {
    await request(app.getHttpServer())
      .post('/occurrences')
      .set('Authorization', 'Bearer citizen')
      .set('Idempotency-Key', 'request-1')
      .send(payload)
      .expect(201, {id: 9, status: 'PENDING'});
    expect(service.create).toHaveBeenCalledExactlyOnceWith(
      10,
      payload,
      'request-1',
    );
  });
});
