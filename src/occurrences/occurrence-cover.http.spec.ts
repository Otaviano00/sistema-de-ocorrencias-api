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

describe('Occurrence cover HTTP', () => {
  const prisma = {occurrenceImage: {findUnique: vi.fn()}};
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
    prisma.occurrenceImage.findUnique.mockReset().mockResolvedValue(null);
  });

  afterAll(async () => {
    await app?.close();
  });

  it.each([
    {mimeType: 'image/png', bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47])},
    {mimeType: 'image/jpeg', bytes: Buffer.from([0xff, 0xd8, 0xff, 0xe0])},
  ])(
    'serves the stored $mimeType bytes publicly with cache headers',
    async ({mimeType, bytes}) => {
      prisma.occurrenceImage.findUnique.mockResolvedValueOnce({
        data: new Uint8Array(bytes),
        mimeType,
      });

      const response = await request(app.getHttpServer())
        .get('/occurrences/248/cover')
        .responseType('blob')
        .expect(200)
        .expect('Content-Type', mimeType)
        .expect('Cache-Control', 'public, max-age=86400');

      expect(Buffer.compare(response.body as Buffer, bytes)).toBe(0);
      expect(prisma.occurrenceImage.findUnique).toHaveBeenCalledExactlyOnceWith(
        {
          where: {occurrenceId: 248},
          select: {data: true, mimeType: true},
        },
      );
    },
  );

  it('returns 404 when the occurrence has no stored image', async () => {
    const response = await request(app.getHttpServer())
      .get('/occurrences/248/cover')
      .expect(404);

    expect(response.body.message).toBe('Imagem da ocorrência não encontrada');
  });

  it('returns 400 for a non-numeric id without querying the database', async () => {
    const response = await request(app.getHttpServer())
      .get('/occurrences/abc/cover')
      .expect(400);

    expect(response.body.statusCode).toBe(400);
    expect(prisma.occurrenceImage.findUnique).not.toHaveBeenCalled();
  });

  it('returns 400 for an out-of-range id without querying the database', async () => {
    const response = await request(app.getHttpServer())
      .get('/occurrences/0/cover')
      .expect(400);

    expect(response.body.message).toBe(
      'ID da ocorrência fora do intervalo válido',
    );
    expect(prisma.occurrenceImage.findUnique).not.toHaveBeenCalled();
  });
});
