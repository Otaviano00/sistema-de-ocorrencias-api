import {
  CanActivate,
  ConflictException,
  ExecutionContext,
  ForbiddenException,
  INestApplication,
  NotFoundException,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import {AuthGuard} from '@nestjs/passport';
import {Test} from '@nestjs/testing';
import request from 'supertest';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {RolesGuard} from '../auth/guard/roles.guard.js';
import {MonitoringsController} from './monitorings.controller.js';
import {MonitoringsService} from './monitorings.service.js';

class JwtTestGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    const auth = req.headers.authorization;
    if (!auth) throw new UnauthorizedException();
    if (auth === 'Bearer admin') {
      req.user = {id: 30, role: 'ADMIN'};
    } else if (auth === 'Bearer moderator') {
      req.user = {id: 20, role: 'MODERATOR'};
    } else {
      req.user = {id: 10, role: 'CITIZEN'};
    }
    return true;
  }
}

describe('MonitoringsController HTTP', () => {
  let app: INestApplication;
  const service = {
    findAllByUser: vi.fn().mockResolvedValue([]),
    findOneByUser: vi.fn().mockResolvedValue({id: 1, userId: 10}),
    create: vi
      .fn()
      .mockImplementation((userId, dto) => ({id: 1, userId, ...dto})),
    cancel: vi.fn().mockResolvedValue({id: 1, isActive: false}),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module = await Test.createTestingModule({
      controllers: [MonitoringsController],
      providers: [RolesGuard, {provide: MonitoringsService, useValue: service}],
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

  it('requires authentication on all monitoring endpoints', async () => {
    await request(app.getHttpServer()).get('/monitorings').expect(401);
    await request(app.getHttpServer()).get('/monitorings/1').expect(401);
    await request(app.getHttpServer())
      .post('/monitorings')
      .send({regionId: 1})
      .expect(401);
    await request(app.getHttpServer()).delete('/monitorings/1').expect(401);
  });

  it.each([
    ['Bearer citizen', 10],
    ['Bearer moderator', 20],
    ['Bearer admin', 30],
  ])(
    'lists monitorings scoped to authenticated user (%s)',
    async (token, expectedUserId) => {
      await request(app.getHttpServer())
        .get('/monitorings')
        .set('Authorization', token)
        .expect(200, []);

      expect(service.findAllByUser).toHaveBeenCalledExactlyOnceWith(
        expectedUserId,
      );
    },
  );

  it('creates monitoring for authenticated user with region, category, or both', async () => {
    await request(app.getHttpServer())
      .post('/monitorings')
      .set('Authorization', 'Bearer citizen')
      .send({regionId: 1})
      .expect(201, {id: 1, userId: 10, regionId: 1});

    await request(app.getHttpServer())
      .post('/monitorings')
      .set('Authorization', 'Bearer moderator')
      .send({categoryId: 2})
      .expect(201, {id: 1, userId: 20, categoryId: 2});

    await request(app.getHttpServer())
      .post('/monitorings')
      .set('Authorization', 'Bearer admin')
      .send({regionId: 1, categoryId: 2})
      .expect(201, {id: 1, userId: 30, regionId: 1, categoryId: 2});
  });

  it('rejects empty or malformed monitoring creation payloads with 400', async () => {
    await request(app.getHttpServer())
      .post('/monitorings')
      .set('Authorization', 'Bearer citizen')
      .send({})
      .expect(400);

    await request(app.getHttpServer())
      .post('/monitorings')
      .set('Authorization', 'Bearer citizen')
      .send({regionId: -1})
      .expect(400);

    await request(app.getHttpServer())
      .post('/monitorings')
      .set('Authorization', 'Bearer citizen')
      .send({regionId: 1, extra: 'nope'})
      .expect(400);
  });

  it('returns 409 when creating a duplicate monitoring', async () => {
    service.create.mockRejectedValueOnce(
      new ConflictException(
        'Monitoramento já configurado para estes critérios.',
      ),
    );

    await request(app.getHttpServer())
      .post('/monitorings')
      .set('Authorization', 'Bearer citizen')
      .send({regionId: 1})
      .expect(409);
  });

  it('cancels a monitoring for the authenticated owner', async () => {
    await request(app.getHttpServer())
      .delete('/monitorings/1')
      .set('Authorization', 'Bearer citizen')
      .expect(200, {id: 1, isActive: false});
    expect(service.cancel).toHaveBeenCalledExactlyOnceWith(10, 1);
  });

  it('gets a monitoring by id for owner and maps 403/404 errors', async () => {
    await request(app.getHttpServer())
      .get('/monitorings/1')
      .set('Authorization', 'Bearer citizen')
      .expect(200, {id: 1, userId: 10});

    expect(service.findOneByUser).toHaveBeenCalledExactlyOnceWith(10, 1);

    service.findOneByUser.mockRejectedValueOnce(
      new ForbiddenException(
        'Você não tem permissão para acessar este monitoramento.',
      ),
    );
    await request(app.getHttpServer())
      .get('/monitorings/2')
      .set('Authorization', 'Bearer citizen')
      .expect(403);

    service.findOneByUser.mockRejectedValueOnce(
      new NotFoundException('Monitoramento não encontrado.'),
    );
    await request(app.getHttpServer())
      .get('/monitorings/999')
      .set('Authorization', 'Bearer citizen')
      .expect(404);
  });
});
