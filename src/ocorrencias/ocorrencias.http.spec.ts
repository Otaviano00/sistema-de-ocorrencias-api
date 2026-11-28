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

describe('GET /ocorrencias/:id', () => {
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

  it('returns the public occurrence details with its photo URL without authentication', async () => {
    prisma.occurrence.findUnique.mockResolvedValue({
      id: 248,
      description: 'Buraco na calçada próximo à faixa de pedestres.',
      category: {name: 'Calçadas e vias'},
      region: {name: 'Asa Norte'},
      latitude: -15.7472,
      longitude: -47.8821,
      status: 'PENDING',
      cover: 'https://example.com/ocorrencias/248.jpg',
      createdBy: 42,
    });

    await request(app.getHttpServer()).get('/ocorrencias/248').expect(200, {
      id: 248,
      description: 'Buraco na calçada próximo à faixa de pedestres.',
      category: 'Calçadas e vias',
      region: 'Asa Norte',
      latitude: -15.7472,
      longitude: -47.8821,
      status: 'PENDING',
      cover: 'https://example.com/ocorrencias/248.jpg',
    });
  });

  it.each(['0', '-1', '2147483648'])(
    'rejects out-of-range ID %s before querying Prisma',
    async id => {
      await request(app.getHttpServer()).get(`/ocorrencias/${id}`).expect(400);
      expect(prisma.occurrence.findUnique).not.toHaveBeenCalled();
    },
  );
});
