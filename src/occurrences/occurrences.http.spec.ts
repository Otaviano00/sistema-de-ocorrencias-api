import {
  CanActivate,
  ConflictException,
  ExecutionContext,
  NotFoundException,
  UnauthorizedException,
  ValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import {AuthGuard} from '@nestjs/passport';
import {Test} from '@nestjs/testing';
import request from 'supertest';
import type {App} from 'supertest/types.js';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import {AppModule} from '../app.module.js';
import {RolesGuard} from '../auth/guard/roles.guard.js';
import {PrismaService} from '../prisma/prisma.service.js';
import {OccurrencesController} from './occurrences.controller.js';
import {OccurrencesService} from './occurrences.service.js';

describe('Occurrences HTTP', () => {
  const prisma = {occurrence: {findMany: vi.fn(), findUnique: vi.fn()}};
  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env.RESEND_API_URL = 'https://email.example.test';
    process.env.RESEND_API_TOKEN = 'test-token';
    process.env.EMAIL_FROM = 'test@example.test';
    const module = await Test.createTestingModule({imports: [AppModule]})
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = module.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    prisma.occurrence.findMany.mockReset();
    prisma.occurrence.findUnique.mockReset().mockResolvedValue(null);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('lists map markers for pending and concluded occurrences without authentication', async () => {
    const markers = [
      {id: 248, latitude: -15.7472, longitude: -47.8821, status: 'PENDING'},
      {id: 249, latitude: -15.8335, longitude: -48.0566, status: 'CONCLUDED'},
    ];
    prisma.occurrence.findMany.mockResolvedValueOnce(markers);

    await request(app.getHttpServer()).get('/occurrences').expect(200, markers);
    expect(prisma.occurrence.findMany).toHaveBeenCalledExactlyOnceWith({
      select: {id: true, latitude: true, longitude: true, status: true},
    });
  });

  it('returns an empty marker list when there are no occurrences', async () => {
    prisma.occurrence.findMany.mockResolvedValueOnce([]);

    await request(app.getHttpServer()).get('/occurrences').expect(200, []);
  });

  it('returns public statistics from persisted occurrences', async () => {
    prisma.occurrence.findMany.mockResolvedValueOnce([
      {
        createdAt: new Date('2026-11-05T12:00:00.000Z'),
        status: 'PENDING',
        category: {id: 2, name: 'Vias'},
        region: {id: 4, name: 'Asa Norte'},
      },
    ]);

    await request(app.getHttpServer())
      .get('/occurrences/statistics')
      .expect(200, {
        summary: {
          total: 1,
          pending: 1,
          concluded: 0,
          completionRate: 0,
        },
        evolution: [{period: '2026-11', total: 1, pending: 1, concluded: 0}],
        categories: [{id: 2, name: 'Vias', total: 1}],
        regions: [
          {
            id: 4,
            name: 'Asa Norte',
            total: 1,
            pending: 1,
            concluded: 0,
          },
        ],
      });
  });

  it.each([
    {scenario: 'a cover URL', cover: 'https://example.com/occurrences/248.jpg'},
    {scenario: 'no cover', cover: null},
  ])(
    'returns public details with $scenario without authentication',
    async ({cover}) => {
      prisma.occurrence.findUnique.mockResolvedValue({
        id: 248,
        title: 'Buraco na calçada',
        description: 'Buraco na calçada próximo à faixa de pedestres.',
        validated: false,
        category: {name: 'Calçadas e vias'},
        region: {name: 'Asa Norte'},
        latitude: -15.7472,
        longitude: -47.8821,
        status: 'PENDING',
        cover,
        createdBy: 42,
      });

      await request(app.getHttpServer()).get('/occurrences/248').expect(200, {
        id: 248,
        title: 'Buraco na calçada',
        description: 'Buraco na calçada próximo à faixa de pedestres.',
        validated: false,
        category: 'Calçadas e vias',
        region: 'Asa Norte',
        latitude: -15.7472,
        longitude: -47.8821,
        status: 'PENDING',
        cover,
      });
    },
  );

  it('returns 404 when no occurrence matches a valid ID', async () => {
    await request(app.getHttpServer()).get('/occurrences/999').expect(404);
    expect(prisma.occurrence.findUnique).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({where: {id: 999}}),
    );
  });

  it.each(['0', '-1', '2147483648'])(
    'rejects out-of-range ID %s before querying Prisma',
    async id => {
      await request(app.getHttpServer()).get(`/occurrences/${id}`).expect(400);
      expect(prisma.occurrence.findUnique).not.toHaveBeenCalled();
    },
  );
});

class JwtTestGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    const authorization = req.headers.authorization;
    if (!authorization) throw new UnauthorizedException();

    if (authorization === 'Bearer moderator') {
      req.user = {id: 2, role: 'MODERATOR'};
    } else if (authorization === 'Bearer admin') {
      req.user = {id: 3, role: 'ADMIN'};
    } else {
      req.user = {id: 1, role: 'CITIZEN'};
    }
    return true;
  }
}

describe('OccurrencesController HTTP', () => {
  let app: INestApplication;
  const service = {validate: vi.fn(), conclude: vi.fn()};

  beforeEach(async () => {
    vi.clearAllMocks();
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
    service.validate.mockResolvedValue({
      id: 7,
      title: 'Buraco na via',
      status: 'PENDING',
      validated: true,
    });
  });

  afterEach(async () => app.close());

  it('requires authentication', async () => {
    await request(app.getHttpServer())
      .patch('/occurrences/7/validate')
      .expect(401);
  });

  it.each(['citizen', 'admin'])('forbids validation by %s', async role => {
    await request(app.getHttpServer())
      .patch('/occurrences/7/validate')
      .set('Authorization', `Bearer ${role}`)
      .expect(403);
    expect(service.validate).not.toHaveBeenCalled();
  });

  it('allows moderators and preserves pending status in the response', async () => {
    await request(app.getHttpServer())
      .patch('/occurrences/7/validate')
      .set('Authorization', 'Bearer moderator')
      .expect(200, {
        id: 7,
        title: 'Buraco na via',
        status: 'PENDING',
        validated: true,
      });

    expect(service.validate).toHaveBeenCalledExactlyOnceWith(7);
  });

  it('accepts an idempotent repeat request', async () => {
    await request(app.getHttpServer())
      .patch('/occurrences/7/validate')
      .set('Authorization', 'Bearer moderator')
      .expect(200);
    await request(app.getHttpServer())
      .patch('/occurrences/7/validate')
      .set('Authorization', 'Bearer moderator')
      .expect(200);
    expect(service.validate).toHaveBeenCalledTimes(2);
  });

  it('rejects invalid ids and extra body fields', async () => {
    await request(app.getHttpServer())
      .patch('/occurrences/not-a-number/validate')
      .set('Authorization', 'Bearer moderator')
      .expect(400);
    await request(app.getHttpServer())
      .patch('/occurrences/7/validate')
      .set('Authorization', 'Bearer moderator')
      .send({status: 'CONCLUDED'})
      .expect(400);
  });

  it('maps missing and concluded occurrences to 404 and 409', async () => {
    service.validate.mockRejectedValueOnce(
      new NotFoundException('Ocorrência não encontrada.'),
    );
    await request(app.getHttpServer())
      .patch('/occurrences/999/validate')
      .set('Authorization', 'Bearer moderator')
      .expect(404);

    service.validate.mockRejectedValueOnce(
      new ConflictException('Não é possível validar uma ocorrência concluída.'),
    );
    await request(app.getHttpServer())
      .patch('/occurrences/8/validate')
      .set('Authorization', 'Bearer moderator')
      .expect(409);
  });

  it('requires a moderator to conclude an occurrence', async () => {
    await request(app.getHttpServer())
      .patch('/occurrences/7/conclude')
      .expect(401);
    await request(app.getHttpServer())
      .patch('/occurrences/7/conclude')
      .set('Authorization', 'Bearer citizen')
      .expect(403);
  });

  it('concludes a validated occurrence for a moderator', async () => {
    const concluded = {
      id: 7,
      status: 'CONCLUDED',
      validated: true,
      concludedAt: new Date('2026-11-29T12:00:00.000Z'),
    };
    service.conclude.mockResolvedValue(concluded);

    await request(app.getHttpServer())
      .patch('/occurrences/7/conclude')
      .set('Authorization', 'Bearer moderator')
      .expect(200, {
        ...concluded,
        concludedAt: concluded.concludedAt.toISOString(),
      });
    expect(service.conclude).toHaveBeenCalledExactlyOnceWith(7);
  });

  it('rejects invalid conclusion requests and reports conflicts', async () => {
    await request(app.getHttpServer())
      .patch('/occurrences/not-a-number/conclude')
      .set('Authorization', 'Bearer moderator')
      .expect(400);
    await request(app.getHttpServer())
      .patch('/occurrences/7/conclude')
      .set('Authorization', 'Bearer moderator')
      .send({status: 'CONCLUDED'})
      .expect(400);

    service.conclude.mockRejectedValueOnce(
      new ConflictException('A ocorrência já está concluída.'),
    );
    await request(app.getHttpServer())
      .patch('/occurrences/7/conclude')
      .set('Authorization', 'Bearer moderator')
      .expect(409);
  });
});
