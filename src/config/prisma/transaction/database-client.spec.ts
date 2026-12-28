import type { Prisma } from 'src/generated/prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma.service';
import { DatabaseClient } from './database-client';
import { TransactionContext } from './transaction-context';

describe('DatabaseClient', () => {
  let context: TransactionContext;
  let prisma: PrismaService;
  let client: Prisma.TransactionClient;
  let database: DatabaseClient;

  beforeEach(() => {
    context = new TransactionContext();
    prisma = {} as PrismaService;
    client = {} as Prisma.TransactionClient;

    database = new DatabaseClient(context, prisma);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('client', () => {
    it('должен возвращать PrismaService при отсутствии активной транзакции', () => {
      const spy = vi.spyOn(context, 'getClient').mockReturnValue(undefined);

      const result = database.client;

      expect(result).toBe(prisma);
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('должен возвращать транзакционный клиент при наличии активной транзакции', () => {
      const spy = vi.spyOn(context, 'getClient').mockReturnValue(client);

      const result = database.client;

      expect(result).toBe(client);
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  describe('transactionClient', () => {
    it('должен возвращать транзакционный клиент при наличии активной транзакции', () => {
      const spy = vi.spyOn(context, 'getClient').mockReturnValue(client);

      const result = database.transactionClient;

      expect(result).toBe(client);
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('должен выбрасывать исключение при отсутствии активной транзакции', () => {
      const spy = vi.spyOn(context, 'getClient').mockReturnValue(undefined);

      expect(() => database.transactionClient).toThrow(
        'Для выполнения операции необходим активный транзакционный контекст',
      );

      expect(spy).toHaveBeenCalledTimes(1);
    });
  });
});
