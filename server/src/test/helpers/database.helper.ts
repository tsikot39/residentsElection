import { PrismaClient } from '@prisma/client';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';

export const prismaMock = mockDeep<PrismaClient>();

export function resetDatabase() {
  mockReset(prismaMock);
}

/**
 * Clean test database - use in beforeEach/afterEach
 */
export async function cleanDatabase(prisma: PrismaClient) {
  const tablenames = await prisma.$queryRaw<
    Array<{ tablename: string }>
  >`SELECT tablename FROM pg_tables WHERE schemaname='public'`;

  const tables = tablenames
    .map(({ tablename }) => tablename)
    .filter((name) => name !== '_prisma_migrations')
    .map((name) => `"public"."${name}"`)
    .join(', ');

  try {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tables} CASCADE;`);
  } catch (error) {
    console.log({ error });
  }
}

/**
 * Setup test transaction - automatically rollback after test
 */
export async function withTransaction<T>(
  prisma: PrismaClient,
  callback: (tx: any) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    const result = await callback(tx);
    throw new Error('Rollback'); // Force rollback
  }).catch((e) => {
    if (e.message === 'Rollback') {
      return undefined as T;
    }
    throw e;
  });
}
