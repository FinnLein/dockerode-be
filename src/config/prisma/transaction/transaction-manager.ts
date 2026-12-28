import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { TransactionContext } from './transaction-context';

@Injectable()
export class TransactionManager {
  private readonly logger = new Logger(TransactionManager.name);

  constructor(
    private readonly transactionContext: TransactionContext,
    private readonly prisma: PrismaService,
  ) {}

  async run<T>(callback: () => Promise<T>): Promise<T> {
    const state = this.transactionContext.getState();

    if (state) {
      return callback();
    }

    const afterCommitCallbacks: Array<() => Promise<unknown>> = [];

    const result = await this.prisma.$transaction((tx) => {
      return this.transactionContext.run(
        { client: tx, afterCommitCallbacks },
        callback,
      );
    });

    for (const commitCallback of afterCommitCallbacks) {
      try {
        await commitCallback();
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);

        this.logger.error(
          `Ошибка выполнения after-commit callback: ${errorMessage}`,
          error instanceof Error ? error.stack : undefined,
        );
      }
    }

    return result;
  }

  afterCommit(callback: () => Promise<unknown>) {
    const state = this.transactionContext.getState();

    if (!state) {
      throw new Error(
        'Невозможно зарегистрировать after-commit callback вне активной транзакции.',
      );
    }

    state.afterCommitCallbacks.push(callback);
  }
}
