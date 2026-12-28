import type { PrismaService } from '@config/prisma';
import { DatabaseClient } from '@config/prisma/transaction/database-client';
import { TransactionContext } from '@config/prisma/transaction/transaction-context';
import { TransactionManager } from '@config/prisma/transaction/transaction-manager';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { TestDatabase } from './setup/test-database';

describe('TransactionIntegration', () => {
  const testDatabase = new TestDatabase();

  let prisma: PrismaService;
  let context: TransactionContext;
  let transactionManager: TransactionManager;
  let database: DatabaseClient;

  beforeAll(async () => {
    await testDatabase.start();

    prisma = testDatabase.getPrisma();

    await prisma.$executeRaw`
			CREATE TABLE transaction_test (
				id SERIAL PRIMARY KEY,
				value TEXT NOT NULL
			);
		`;
  });

  beforeEach(async () => {
    context = new TransactionContext();
    transactionManager = new TransactionManager(context, prisma);
    database = new DatabaseClient(context, prisma);

    await prisma.$executeRaw`
			TRUNCATE TABLE transaction_test RESTART IDENTITY
		`;
  });

  afterAll(async () => {
    await testDatabase.stop();
  });

  it('должен успешно выполнять запрос к тестовой базе данных', async () => {
    const result = await database.client.$queryRaw<{ value: number }[]>`
			SELECT 1 AS value
		`;

    expect(result[0]).toEqual({ value: 1 });
  });

  it('должен сохранять изменения после успешного завершения транзакции', async () => {
    const value = 'test commit';

    await transactionManager.run(async () => {
      await database.client.$executeRaw`
				INSERT INTO transaction_test (value) VALUES (${value})
			`;
    });

    const result = await prisma.$queryRaw<{ value: string }[]>`
			SELECT value FROM transaction_test`;

    expect(result).toEqual([{ value }]);
  });

  it('должен откатывать изменения при возникновении исключения', async () => {
    const value = 'test rollback';
    const error = new Error('Transaction failed');

    const promise = transactionManager.run(async () => {
      await database.client.$executeRaw`
				INSERT INTO transaction_test (value) VALUES (${value})
			`;

      throw error;
    });

    await expect(promise).rejects.toThrow(error);

    const result = await prisma.$queryRaw<{ value: string }[]>`
			SELECT value FROM transaction_test
			`;

    expect(result).toHaveLength(0);
  });

  it('должен блокировать конкурентное обновление строки до завершения транзакции', async () => {
    const initialValue = 'initial';
    const updatedValue = 'updated';

    await prisma.$executeRaw`
			INSERT INTO transaction_test (value) VALUES (${initialValue})
		`;

    const lockAcquired = Promise.withResolvers<void>();
    const releaseLock = Promise.withResolvers<void>();

    const transactionA = transactionManager.run(async () => {
      const result = await database.transactionClient.$queryRaw<
        { id: number; value: string }[]
      >`
				SELECT id, value 
				FROM transaction_test
				WHERE id = 1 
				FOR UPDATE
			`;

      lockAcquired.resolve();

      await releaseLock.promise;

      return result;
    });

    void transactionA.catch((error: unknown) => {
      lockAcquired.reject(error);
    });

    let result: {
      id: number;
      value: string;
    }[];

    try {
      await lockAcquired.promise;

      const transactionB = transactionManager.run(async () => {
        await database.transactionClient.$executeRaw`
				SET LOCAL lock_timeout = '500ms';
			`;

        await database.transactionClient.$executeRaw`
				UPDATE transaction_test
				SET value = ${updatedValue}
				WHERE id = 1;
			`;
      });

      await expect(transactionB).rejects.toMatchObject({
        code: 'P2010',
        meta: {
          driverAdapterError: {
            cause: {
              originalCode: '55P03',
            },
          },
        },
      });
    } finally {
      releaseLock.resolve();
      result = await transactionA;
    }

    expect(result).toEqual([{ id: 1, value: initialValue }]);
  });
});
