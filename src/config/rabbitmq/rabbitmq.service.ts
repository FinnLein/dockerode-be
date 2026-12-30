import { Injectable } from '@nestjs/common';
import { RabbitMQConnectionService } from './rabbitmq-connection.service';
import { RabbitMQSubscriptionsService } from './rabbitmq-subscriptions.service';
import type {
  MessageHandler,
  SubscribeToExchangeInput,
} from './rabbitmq.types';
import { RabbitMQPublisherService } from './rabbitmq-publisher.service';

@Injectable()
export class RabbitMQService {
  constructor(
    private readonly connection: RabbitMQConnectionService,
    private readonly subscriptions: RabbitMQSubscriptionsService,
    private readonly publisher: RabbitMQPublisherService,
  ) {}

  async publish(
    queue: string,
    message: Record<string, unknown>,
  ): Promise<void> {
    const channel = this.connection.getChannel();

    await channel.assertQueue(queue, { durable: true });

    const buffer = Buffer.from(JSON.stringify(message));

    return this.publisher.publish({
      channel,
      exchange: '',
      routingKey: queue,
      buffer,
      options: {
        persistent: true,
        mandatory: true,
      },
    });
  }

  async broadcast(exchangeName: string, message: Record<string, unknown>) {
    const channel = this.connection.getChannel();
    await channel.assertExchange(exchangeName, 'fanout', { durable: false });

    const buffer = Buffer.from(JSON.stringify(message));

    return this.publisher.publish({
      channel,
      exchange: exchangeName,
      routingKey: '',
      buffer,
      options: {
        persistent: false,
        mandatory: false,
      },
    });
  }

  async consume(queueName: string, handler: MessageHandler) {
    await this.subscriptions.register(this.connection.getChannel(), {
      kind: 'queue',
      queueName,
      handler,
    });
  }

  async subscribeToExchange(input: SubscribeToExchangeInput) {
    await this.subscriptions.register(this.connection.getChannel(), {
      ...input,
      kind: 'exchange',
    });
  }
}
