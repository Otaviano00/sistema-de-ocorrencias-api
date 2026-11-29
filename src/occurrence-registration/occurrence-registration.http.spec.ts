import {
  CanActivate,
  ExecutionContext,
  INestApplication,
  UnauthorizedException,
  UnprocessableEntityException,
  ValidationPipe,
} from '@nestjs/common';
import {AuthGuard} from '@nestjs/passport';
import {Test} from '@nestjs/testing';
import request from 'supertest';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {RolesGuard} from '../auth/guard/roles.guard.js';
import {OccurrenceRegistrationController} from './occurrence-registration.controller.js';
import {OccurrenceRegistrationService} from './occurrence-registration.service.js';

class JwtTestGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    if (!req.headers.authorization) throw new UnauthorizedException();
    req.user = {id: 10, role: 'CITIZEN'};
    return true;
  }
}

const result = {
  allowed: true,
  region: {id: 1, name: 'Asa Norte', isActive: true},
  category: {id: 2, name: 'Buraco na via', isActive: true},
  location: {neighborhood: 'Asa Norte'},
};

describe('OccurrenceRegistrationController HTTP', () => {
  let app: INestApplication;
  const service = {preflight: vi.fn().mockResolvedValue(result)};

  beforeEach(async () => {
    vi.clearAllMocks();
    service.preflight.mockResolvedValue(result);
    const module = await Test.createTestingModule({
      controllers: [OccurrenceRegistrationController],
      providers: [
        RolesGuard,
        {provide: OccurrenceRegistrationService, useValue: service},
      ],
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
      .post('/occurrence-registration/preflight')
      .send({latitude: -15.763, longitude: -47.878, categoryId: 2})
      .expect(401);
    expect(service.preflight).not.toHaveBeenCalled();
  });

  it('preflights region and category for an authenticated user', async () => {
    await request(app.getHttpServer())
      .post('/occurrence-registration/preflight')
      .set('Authorization', 'Bearer citizen')
      .send({latitude: -15.763, longitude: -47.878, categoryId: 2})
      .expect(200, result);

    expect(service.preflight).toHaveBeenCalledWith({
      latitude: -15.763,
      longitude: -47.878,
      categoryId: 2,
    });
  });

  it.each([
    {},
    {latitude: '-15.763', longitude: -47.878, categoryId: 2},
    {latitude: -15.763, longitude: -47.878},
    {latitude: -15.763, longitude: -47.878, categoryId: 2, extra: true},
  ])('rejects invalid payload %j with HTTP 400', async payload => {
    await request(app.getHttpServer())
      .post('/occurrence-registration/preflight')
      .set('Authorization', 'Bearer citizen')
      .send(payload)
      .expect(400);
  });

  it('maps an inconclusive or unattended region to HTTP 422', async () => {
    service.preflight.mockRejectedValueOnce(
      new UnprocessableEntityException({
        allowed: false,
        reason: 'REGION_NOT_ATTENDED',
        message: 'O bairro não está atendido ou a região está inativa.',
      }),
    );

    const response = await request(app.getHttpServer())
      .post('/occurrence-registration/preflight')
      .set('Authorization', 'Bearer citizen')
      .send({latitude: -15.763, longitude: -47.878, categoryId: 2})
      .expect(422);

    expect(response.body).toMatchObject({
      allowed: false,
      reason: 'REGION_NOT_ATTENDED',
    });
  });
});
