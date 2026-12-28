import { RabbitMQService } from '@config/rabbitmq';
import { Injectable } from '@nestjs/common';
import { SUGGESTION_EXCHANGE } from './suggestion-event.constants';
import { SuggestionEvent } from './suggestion-event.types';

@Injectable()
export class SuggestionEventPublisher {
  constructor(private readonly rabbitMQService: RabbitMQService) {}

  async publish(event: SuggestionEvent) {
    await this.rabbitMQService.broadcast(SUGGESTION_EXCHANGE, { ...event });
  }
}
