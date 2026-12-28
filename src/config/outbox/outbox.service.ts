import { Injectable } from '@nestjs/common';
import { OutboxRepository } from './outbox.repository';
import { OutboxEvent } from './outbox.types';

@Injectable()
export class OutboxService {
  constructor(private readonly outboxRepository: OutboxRepository) {}

  async append(event: OutboxEvent) {
    return this.outboxRepository.create(event);
  }
}
