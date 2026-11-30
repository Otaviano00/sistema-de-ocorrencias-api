import {ValidationPipe, type INestApplication} from '@nestjs/common';
import {Test} from '@nestjs/testing';
import request from 'supertest';
import type {App} from 'supertest/types.js';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import {AppModule} from '../app.module.js';
import {PrismaService} from '../prisma/prisma.service.js';

describe('Statistics PDF HTTP', () => {
  const prisma = {occurrence: {findMany: vi.fn()}};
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
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  beforeEach(() => {
    prisma.occurrence.findMany.mockReset().mockResolvedValue([]);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('downloads the filtered statistics as a PDF attachment', async () => {
    prisma.occurrence.findMany.mockResolvedValueOnce([
      {
        createdAt: new Date('2026-11-05T12:00:00.000Z'),
        status: 'PENDING',
        category: {id: 2, name: 'Vias'},
        region: {id: 4, name: 'Asa Norte'},
      },
    ]);

    const response = await request(app.getHttpServer())
      .get('/occurrences/statistics/pdf')
      .query({
        from: '2026-11-01',
        to: '2026-11-30',
        regionId: 4,
        status: 'PENDING',
      })
      .responseType('blob')
      .expect(200)
      .expect('Content-Type', 'application/pdf')
      .expect('Content-Disposition', 'attachment; filename="estatisticas.pdf"');

    expect((response.body as Buffer).subarray(0, 5).toString('latin1')).toBe(
      '%PDF-',
    );
    expect(prisma.occurrence.findMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: {
          createdAt: {
            gte: new Date('2026-11-01T00:00:00.000Z'),
            lt: new Date('2026-12-01T00:00:00.000Z'),
          },
          regionId: 4,
          status: 'PENDING',
        },
      }),
    );
  });

  it('still downloads a PDF when there are no occurrences', async () => {
    const response = await request(app.getHttpServer())
      .get('/occurrences/statistics/pdf')
      .responseType('blob')
      .expect(200)
      .expect('Content-Type', 'application/pdf');

    expect((response.body as Buffer).subarray(0, 5).toString('latin1')).toBe(
      '%PDF-',
    );
  });

  it.each([
    {scenario: 'an unknown status', query: {status: 'FOO'}},
    {scenario: 'a non-positive region', query: {regionId: 0}},
  ])('rejects $scenario with 400', async ({query}) => {
    const response = await request(app.getHttpServer())
      .get('/occurrences/statistics/pdf')
      .query(query)
      .expect(400);

    expect(response.body.statusCode).toBe(400);
    expect(prisma.occurrence.findMany).not.toHaveBeenCalled();
  });

  it('rejects a start date after the end date with 400', async () => {
    const response = await request(app.getHttpServer())
      .get('/occurrences/statistics/pdf')
      .query({from: '2026-12-01', to: '2026-11-01'})
      .expect(400);

    expect(response.body.message).toBe(
      'A data inicial deve ser anterior ou igual à data final.',
    );
    expect(prisma.occurrence.findMany).not.toHaveBeenCalled();
  });
});
