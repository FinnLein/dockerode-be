import type { Prisma } from 'src/generated/prisma/client';

interface TransactionState {
  client: Prisma.TransactionClient;
  afterCommitCallbacks: Array<() => Promise<unknown>>;
}

export type { TransactionState };
