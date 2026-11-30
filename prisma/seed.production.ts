import {PrismaPg} from '@prisma/adapter-pg';
import 'dotenv-expand/config';
import {PrismaClient} from '../src/generated/prisma/client.js';
import {createPrismaPgConfig} from '../src/prisma/prisma-pg.config.js';
import {
  PRODUCTION_CATEGORIES,
  PRODUCTION_REGIONS,
} from './production-seed-data.js';

const adapter = new PrismaPg(
  createPrismaPgConfig(process.env['DATABASE_URL']!),
);
const prisma = new PrismaClient({adapter});

async function seedProductionReferences() {
  return prisma.$transaction(async transaction => {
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
