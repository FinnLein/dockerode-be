import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { DatabaseClient } from './transaction/database-client';
import { TransactionContext } from './transaction/transaction-context';
import { TransactionManager } from './transaction/transaction-manager';

@Global()
@Module({
  providers: [
    PrismaService,
    DatabaseClient,
    TransactionManager,
    TransactionContext
  ],
  exports: [
    PrismaService,
    DatabaseClient,
    TransactionManager
  ],
})
export class PrismaModule { }
