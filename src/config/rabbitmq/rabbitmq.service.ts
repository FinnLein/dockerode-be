import { Injectable } from '@nestjs/common';
import { RabbitMQConnectionService } from './rabbitmq-connection.service';
import { RabbitMQSubscriptionsService } from './rabbitmq-subscriptions.service';
import type {
  MessageHandler,
  SubscribeToExchangeInput,
} from './rabbitmq.types';

@Injectable()
export class RabbitMQService {
  constructor(
    private readonly connection: RabbitMQConnectionService,
    private readonly subscriptions: RabbitMQSubscriptionsService,
  ) {}

  async publish(queue: string, message: Record<string, unknown>) {
    const channel = this.connection.getChannel();
    await channel.assertQueue(queue, { durable: true });

    const buffer = Buffer.from(JSON.stringify(message));
    channel.sendToQueue(queue, buffer, { persistent: true });
  }

  async broadcast(exchangeName: string, message: Record<string, unknown>) {
    const channel = this.connection.getChannel();
    await channel.assertExchange(exchangeName, 'fanout', { durable: false });

    const buffer = Buffer.from(JSON.stringify(message));
    channel.publish(exchangeName, '', buffer);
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
