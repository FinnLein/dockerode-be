import { Injectable } from '@nestjs/common';
import { DatabaseClient } from '../prisma';
import { CreateOutboxMessageInput } from './outbox.types';

@Injectable()
export class OutboxRepository {
  constructor(private readonly database: DatabaseClient) {}

  create(input: CreateOutboxMessageInput) {
    return this.database.transactionClient.outboxMessage.create({
      data: input,
    });
  }
}
