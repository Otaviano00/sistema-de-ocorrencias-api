import {randomUUID} from 'node:crypto';
import {
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import {AuthGuard} from '@nestjs/passport';
import {Test} from '@nestjs/testing';
import request from 'supertest';
import {afterAll, beforeAll, describe, expect, it, vi} from 'vitest';
import {AppModule} from '../src/app.module.js';
import {PrismaService} from '../src/prisma/prisma.service.js';

class ModeratorTestGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    if (!req.headers.authorization) throw new UnauthorizedException();
    req.user = {id: 2, role: 'MODERATOR'};
    return true;
  }
}

describe('Occurrence E2E', () => {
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
                title: 'Occurrence marker test fixture',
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

  describe('PATCH /occurrences/:id/validate (e2e)', () => {
    let app: INestApplication;
    const occurrence = {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    };

    beforeAll(async () => {
      const module = await Test.createTestingModule({imports: [AppModule]})
        .overrideProvider(PrismaService)
        .useValue({occurrence})
        .overrideGuard(AuthGuard('jwt'))
        .useClass(ModeratorTestGuard)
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

    afterAll(async () => app.close());

    it('validates a pending occurrence without changing its status', async () => {
      occurrence.findUnique.mockResolvedValueOnce({
        id: 1,
        title: 'Via danificada',
        status: 'PENDING',
        validated: false,
      });
      occurrence.update.mockResolvedValueOnce({
        id: 1,
        title: 'Via danificada',
        status: 'PENDING',
        validated: true,
      });

      await request(app.getHttpServer())
        .patch('/occurrences/1/validate')
        .set('Authorization', 'Bearer moderator')
        .expect(200, {
          id: 1,
          title: 'Via danificada',
          status: 'PENDING',
          validated: true,
        });
      expect(occurrence.update).toHaveBeenCalledExactlyOnceWith({
        where: {id: 1},
        data: {validated: true},
      });
    });

    it('concludes a validated pending occurrence atomically', async () => {
      const concludedAt = new Date('2026-11-29T12:00:00.000Z');
      vi.useFakeTimers();
      vi.setSystemTime(concludedAt);
      occurrence.updateMany.mockResolvedValueOnce({count: 1});
      occurrence.findUnique.mockResolvedValueOnce({
        id: 1,
        title: 'Via danificada',
        createdBy: 42,
        status: 'CONCLUDED',
        validated: true,
        concludedAt,
      });

      await request(app.getHttpServer())
        .patch('/occurrences/1/conclude')
        .set('Authorization', 'Bearer moderator')
        .expect(200, {
          id: 1,
          title: 'Via danificada',
          createdBy: 42,
          status: 'CONCLUDED',
          validated: true,
          concludedAt: concludedAt.toISOString(),
        });
      expect(occurrence.updateMany).toHaveBeenCalledExactlyOnceWith({
        where: {id: 1, status: 'PENDING', validated: true},
        data: {status: 'CONCLUDED', concludedAt},
      });
      vi.useRealTimers();
    });
  });
});
