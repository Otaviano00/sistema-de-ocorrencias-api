import {
  CanActivate,
  ExecutionContext,
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import {Reflector} from '@nestjs/core';
import {AuthGuard} from '@nestjs/passport';
import {Test} from '@nestjs/testing';
import request from 'supertest';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {RolesGuard} from '../auth/guard/roles.guard.js';
import {RegionsController} from './regions.controller.js';
import {RegionsService} from './regions.service.js';

class JwtTestGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    if (!request.headers.authorization) throw new UnauthorizedException();
    const token = request.headers.authorization;
    const role =
      token === 'Bearer admin'
        ? 'ADMIN'
        : token === 'Bearer moderator'
          ? 'MODERATOR'
          : 'CITIZEN';
    request.user = {role};
    return true;
  }
}

describe('RegionsController HTTP authorization', () => {
  let app: INestApplication;
  const service = {
    findAll: vi.fn().mockResolvedValue([]),
    search: vi.fn().mockResolvedValue([]),
    activate: vi.fn().mockResolvedValue({id: 1, isActive: true}),
    deactivate: vi.fn().mockResolvedValue({id: 1, isActive: false}),
    activateExisting: vi.fn().mockResolvedValue({id: 1, isActive: true}),
    verifyCoordinates: vi.fn().mockResolvedValue({
      allowed: true,
      region: {
        id: 1,
        providerId: '123',
        name: 'Asa Norte',
        municipality: 'Brasília',
        state: 'Distrito Federal',
        isActive: true,
      },
      location: {
        neighborhood: 'Asa Norte',
        municipality: 'Brasília',
        state: 'Distrito Federal',
        displayAddress: 'Asa Norte, Brasília, Distrito Federal, Brasil',
      },
    }),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module = await Test.createTestingModule({
      controllers: [RegionsController],
      providers: [
        Reflector,
        RolesGuard,
        {provide: RegionsService, useValue: service},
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

  it('keeps listing public', async () => {
    await request(app.getHttpServer()).get('/regions').expect(200, []);
  });

  it('requires an administrator for searches and mutations', async () => {
    await request(app.getHttpServer()).get('/regions/search?q=asa').expect(401);
    await request(app.getHttpServer())
      .post('/regions')
      .set('Authorization', 'Bearer citizen')
      .send({
        providerId: '1',
        name: 'Asa',
        municipality: 'Brasília',
        state: 'DF',
      })
      .expect(403);
  });

  it('validates the recognized region payload', async () => {
    await request(app.getHttpServer())
      .post('/regions')
      .set('Authorization', 'Bearer admin')
      .send({providerId: '', name: 'Asa'})
      .expect(400);
  });

  it('updates activation status', async () => {
    await request(app.getHttpServer())
      .patch('/regions/1')
      .set('Authorization', 'Bearer admin')
      .send({isActive: false})
      .expect(200);
    expect(service.deactivate).toHaveBeenCalledWith(1);
  });

  it('requires authentication for POST /regions/check', async () => {
    await request(app.getHttpServer())
      .post('/regions/check')
      .send({latitude: -15.763, longitude: -47.878})
      .expect(401);
    expect(service.verifyCoordinates).not.toHaveBeenCalled();
  });

  it.each(['Bearer citizen', 'Bearer moderator', 'Bearer admin'])(
    'allows %s to verify coordinates with HTTP 200',
    async token => {
      const response = await request(app.getHttpServer())
        .post('/regions/check')
        .set('Authorization', token)
        .send({latitude: -15.763, longitude: -47.878})
        .expect(200);

      expect(response.body).toEqual({
        allowed: true,
        region: {
          id: 1,
          providerId: '123',
          name: 'Asa Norte',
          municipality: 'Brasília',
          state: 'Distrito Federal',
          isActive: true,
        },
        location: {
          neighborhood: 'Asa Norte',
          municipality: 'Brasília',
          state: 'Distrito Federal',
          displayAddress: 'Asa Norte, Brasília, Distrito Federal, Brasil',
        },
      });
      expect(service.verifyCoordinates).toHaveBeenCalledWith({
        latitude: -15.763,
        longitude: -47.878,
      });
    },
  );

  it.each([
    'LOCATION_NOT_FOUND',
    'INCONCLUSIVE_NEIGHBORHOOD',
    'REGION_NOT_ATTENDED',
  ] as const)('returns HTTP 422 for denied %s verification', async reason => {
    service.verifyCoordinates.mockResolvedValueOnce({
      allowed: false,
      reason,
      message: 'Cadastro não permitido.',
    });

    await request(app.getHttpServer())
      .post('/regions/check')
      .set('Authorization', 'Bearer citizen')
      .send({latitude: -15.763, longitude: -47.878})
      .expect(422);
  });

  it('returns HTTP 502 when the maps provider is unavailable', async () => {
    service.verifyCoordinates.mockResolvedValueOnce({
      allowed: false,
      reason: 'EXTERNAL_FAILURE',
      message: 'A consulta ao serviço de mapas falhou.',
    });

    await request(app.getHttpServer())
      .post('/regions/check')
      .set('Authorization', 'Bearer citizen')
      .send({latitude: -15.763, longitude: -47.878})
      .expect(502);
  });

  it('rejects invalid or extra fields on POST /regions/check with HTTP 400', async () => {
    await request(app.getHttpServer())
      .post('/regions/check')
      .set('Authorization', 'Bearer citizen')
      .send({latitude: '-15.763', longitude: -47.878})
      .expect(400);

    await request(app.getHttpServer())
      .post('/regions/check')
      .set('Authorization', 'Bearer citizen')
      .send({latitude: 95, longitude: -47.878})
      .expect(400);

    await request(app.getHttpServer())
      .post('/regions/check')
      .set('Authorization', 'Bearer citizen')
      .send({latitude: -15.763, longitude: -47.878, extra: true})
      .expect(400);

    expect(service.verifyCoordinates).not.toHaveBeenCalled();
  });
});
