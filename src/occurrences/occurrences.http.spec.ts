import type {INestApplication} from '@nestjs/common';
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

describe('GET /occurrences/:id', () => {
  const prisma = {occurrence: {findUnique: vi.fn()}};
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({imports: [AppModule]})
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = module.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    prisma.occurrence.findUnique.mockReset().mockResolvedValue(null);
  });

  afterAll(async () => {
    await app?.close();
  });

  it.each([
    {scenario: 'a cover URL', cover: 'https://example.com/occurrences/248.jpg'},
    {scenario: 'no cover', cover: null},
  ])(
    'returns public details with $scenario without authentication',
    async ({cover}) => {
      prisma.occurrence.findUnique.mockResolvedValue({
        id: 248,
        description: 'Buraco na calçada próximo à faixa de pedestres.',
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
        description: 'Buraco na calçada próximo à faixa de pedestres.',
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
