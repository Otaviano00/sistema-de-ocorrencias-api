import {PrismaPg} from '@prisma/adapter-pg';
import bcrypt from 'bcrypt';
import 'dotenv-expand/config';
import {PrismaClient} from '../src/generated/prisma/client.js';
import {createPrismaPgConfig} from '../src/prisma/prisma-pg.config.js';
import {
  PRODUCTION_CATEGORIES,
  PRODUCTION_REGIONS,
} from './production-seed-data.js';
import {productionUsers} from './production-seed-config.js';

const adapter = new PrismaPg(
  createPrismaPgConfig(process.env['DATABASE_URL']!),
);
const prisma = new PrismaClient({adapter});

async function seedProductionReferences() {
  const users = await Promise.all(
    productionUsers(process.env).map(async user => ({
      ...user,
      passwordHash: await bcrypt.hash(user.password, 12),
    })),
  );

  return prisma.$transaction(async transaction => {
    for (const user of users) {
      await transaction.user.upsert({
        where: {email: user.email},
        create: {
          name: user.name,
          email: user.email,
          passwordHash: user.passwordHash,
          role: user.role,
        },
        update: {
          name: user.name,
          passwordHash: user.passwordHash,
          role: user.role,
        },
      });
    }

    for (const category of PRODUCTION_CATEGORIES) {
      const existing = await transaction.category.findFirst({
        where: {name: category.name},
      });
      if (!existing) {
        await transaction.category.create({
          data: {...category, isActive: true},
        });
      }
    }

    for (const region of PRODUCTION_REGIONS) {
      const data = {
        providerId: region.providerId,
        name: region.name,
        municipality: region.municipality,
        state: region.state,
      };
      await transaction.region.upsert({
        where: {providerId: data.providerId},
        create: {...data, isActive: true},
        update: {
          name: data.name,
          municipality: data.municipality,
          state: data.state,
          isActive: true,
        },
      });
    }
  });
}

seedProductionReferences()
  .then(() => console.log('Seed de produção concluída com sucesso.'))
  .catch(error => {
    console.error('Erro ao executar a seed de produção:', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
