import { Injectable } from '@nestjs/common';
import { Prisma } from 'src/generated/prisma/client';
import { PrismaService } from '../prisma.service';
import { TransactionContext } from './transaction-context';

@Injectable()
export class DatabaseClient {
  constructor(
    private readonly transactionContext: TransactionContext,
    private readonly prisma: PrismaService,
  ) {}

  get client(): Prisma.TransactionClient {
    return this.transactionContext.getClient() ?? this.prisma;
  }

  get transactionClient(): Prisma.TransactionClient {
    const client = this.transactionContext.getClient();

    if (!client) {
      throw new Error(
        'Для выполнения операции необходим активный транзакционный контекст',
      );
    }

    return client;
  }
}
