import type { Prisma } from 'src/generated/prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TransactionContext } from './transaction-context';
import type { TransactionState } from './types';

describe('TransactionContext', () => {
  let context: TransactionContext;
  let client: Prisma.TransactionClient;
  let state: TransactionState;

  beforeEach(() => {
    context = new TransactionContext();
    client = {} as Prisma.TransactionClient;

    state = {
      client,
      afterCommitCallbacks: [],
    };
  });

  it('должен возвращать undefined вне транзакционного контекста', () => {
    expect(context.getClient()).toBeUndefined();
    expect(context.getState()).toBeUndefined();
  });

  it('должен возвращать транзакционный клиент внутри контекста', async () => {
    await context.run(state, () => {
      expect(context.getClient()).toBe(client);
      return Promise.resolve();
    });
  });

  it('должен возвращать состояние транзакции внутри контекста', async () => {
    await context.run(state, () => {
      expect(context.getState()).toBe(state);
      return Promise.resolve();
    });
  });

  it('должен сохранять состояние транзакции после await', async () => {
    await context.run(state, async () => {
      expect(context.getClient()).toBe(client);
      expect(context.getState()).toBe(state);

      await Promise.resolve();

      expect(context.getClient()).toBe(client);
      expect(context.getState()).toBe(state);
    });
  });

  it('должен возвращать результат callback', async () => {
    const result = await context.run(state, () => {
      return Promise.resolve(42);
    });

    expect(result).toBe(42);
  });

  it('должен восстанавливать контекст после завершения операции', async () => {
    await context.run(state, () => {
      expect(context.getClient()).toBe(client);
      expect(context.getState()).toBe(state);
      return Promise.resolve();
    });

    expect(context.getClient()).toBeUndefined();
    expect(context.getState()).toBeUndefined();
  });

  it('должен восстанавливать контекст при возникновении исключения', async () => {
    const result = context.run(state, () => {
      expect(context.getClient()).toBe(client);
      expect(context.getState()).toBe(state);

      return Promise.reject(new Error('Test error'));
    });

    await expect(result).rejects.toThrow('Test error');

    expect(context.getClient()).toBeUndefined();
    expect(context.getState()).toBeUndefined();
  });

  it('должен восстанавливать родительский контекст после вложенного вызова run', async () => {
    const clientB = {} as Prisma.TransactionClient;

    const stateB: TransactionState = {
      client: clientB,
      afterCommitCallbacks: [],
    };

    await context.run(state, async () => {
      expect(context.getClient()).toBe(client);
      expect(context.getState()).toBe(state);

      await context.run(stateB, async () => {
        expect(context.getClient()).toBe(clientB);
        expect(context.getState()).toBe(stateB);

        await Promise.resolve();

        expect(context.getClient()).toBe(clientB);
        expect(context.getState()).toBe(stateB);
      });

      expect(context.getClient()).toBe(client);
      expect(context.getState()).toBe(state);
    });

    expect(context.getClient()).toBeUndefined();
    expect(context.getState()).toBeUndefined();
  });

  it('должен изолировать параллельные транзакционные контексты', async () => {
    const clientB = {} as Prisma.TransactionClient;

    const stateB: TransactionState = {
      client: clientB,
      afterCommitCallbacks: [],
    };

    await Promise.all([
      context.run(state, async () => {
        expect(context.getClient()).toBe(client);
        expect(context.getState()).toBe(state);

        await Promise.resolve();

        expect(context.getClient()).toBe(client);
        expect(context.getState()).toBe(state);
      }),

      context.run(stateB, async () => {
        expect(context.getClient()).toBe(clientB);
        expect(context.getState()).toBe(stateB);

        await Promise.resolve();

        expect(context.getClient()).toBe(clientB);
        expect(context.getState()).toBe(stateB);
      }),
    ]);

    expect(context.getClient()).toBeUndefined();
    expect(context.getState()).toBeUndefined();
  });

  it('должен изолировать afterCommitCallbacks параллельных транзакций', async () => {
    const stateB: TransactionState = {
      client: {} as Prisma.TransactionClient,
      afterCommitCallbacks: [],
    };

    const callbackA = vi.fn(() => Promise.resolve());
    const callbackB = vi.fn(() => Promise.resolve());

    await Promise.all([
      context.run(state, async () => {
        context.getState()!.afterCommitCallbacks.push(callbackA);

        await Promise.resolve();

        expect(context.getState()?.afterCommitCallbacks).toEqual([callbackA]);
      }),

      context.run(stateB, async () => {
        context.getState()!.afterCommitCallbacks.push(callbackB);

        await Promise.resolve();

        expect(context.getState()?.afterCommitCallbacks).toEqual([callbackB]);
      }),
    ]);

    expect(state.afterCommitCallbacks).toEqual([callbackA]);
    expect(stateB.afterCommitCallbacks).toEqual([callbackB]);

    expect(callbackA).not.toHaveBeenCalled();
    expect(callbackB).not.toHaveBeenCalled();
    expect(context.getState()).toBeUndefined();
  });
});
