import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';
import { Prisma } from 'src/generated/prisma/client';
import { TransactionState } from './types';

@Injectable()
export class TransactionContext {
  private readonly storage: AsyncLocalStorage<TransactionState> =
    new AsyncLocalStorage<TransactionState>();

  getClient(): Prisma.TransactionClient | undefined {
    const storage = this.storage.getStore();

    return storage?.client;
  }

  getState(): TransactionState | undefined {
    return this.storage.getStore();
  }

  run<T>(state: TransactionState, callback: () => Promise<T>) {
    return this.storage.run(state, callback);
  }
}
