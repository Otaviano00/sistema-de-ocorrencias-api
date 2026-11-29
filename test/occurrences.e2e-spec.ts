import {randomUUID} from 'node:crypto';
import {Test} from '@nestjs/testing';
import request from 'supertest';
import {afterAll, describe, expect, it} from 'vitest';
import {AppModule} from '../src/app.module.js';
import {PrismaService} from '../src/prisma/prisma.service.js';

describe('GET /occurrences (e2e)', () => {
  const prisma = new PrismaService();

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('lists occurrences linked to an inactive category or region', async () => {
    const cases = [
      {
        categoryActive: false,
        regionActive: true,
        latitude: -15.7472,
        longitude: -47.8821,
        status: 'PENDING',
      },
      {
        categoryActive: true,
        regionActive: false,
        latitude: -15.8335,
        longitude: -48.0566,
        status: 'CONCLUDED',
      },
    ] as const;
    const rollback = new Error('Roll back occurrence test fixtures');

    await expect(
      prisma.$transaction(async transaction => {
        const author = await transaction.user.create({
          data: {
            name: 'Occurrences E2E',
            email: `${randomUUID()}@example.com`,
            passwordHash: 'unused',
          },
          select: {id: true},
        });
        const expectedMarkers = await Promise.all(
          cases.map(async ({categoryActive, regionActive, ...marker}) => {
            const {id} = await transaction.occurrence.create({
              data: {
                ...marker,
                description: 'Occurrence marker test fixture',
                author: {connect: {id: author.id}},
                category: {
                  create: {name: 'Test category', isActive: categoryActive},
                },
                region: {
                  create: {name: 'Test region', isActive: regionActive},
                },
              },
              select: {id: true},
            });
            return {id, ...marker};
          }),
        );

        const module = await Test.createTestingModule({imports: [AppModule]})
          .overrideProvider(PrismaService)
          .useValue({occurrence: transaction.occurrence})
          .compile();
        const app = module.createNestApplication();

        try {
          await app.init();
          const response = await request(app.getHttpServer())
            .get('/occurrences')
            .expect(200);
          expect(response.body).toEqual(
            expect.arrayContaining(expectedMarkers),
          );
        } finally {
          await app.close();
        }

        throw rollback;
      }),
    ).rejects.toBe(rollback);
  });
});
