import { Injectable, Logger } from '@nestjs/common';
import type { Channel } from 'amqplib';
import { RabbitMQMessageService } from './rabbitmq-message.service';
import type {
  ExchangeSubscription,
  MessageHandler,
  Subscription,
} from './rabbitmq.types';

@Injectable()
export class RabbitMQSubscriptionsService {
  private readonly logger = new Logger(RabbitMQSubscriptionsService.name);
  private readonly subscriptions: Subscription[] = [];

  constructor(private readonly messages: RabbitMQMessageService) {}

  async register(channel: Channel, subscription: Subscription): Promise<void> {
    this.subscriptions.push(subscription);
    await this.activate(channel, subscription);
  }

  async restore(channel: Channel): Promise<void> {
    for (const subscription of this.subscriptions) {
      await this.activate(channel, subscription);
    }

    if (this.subscriptions.length > 0) {
      this.logger.log(
        `Restored ${this.subscriptions.length} RabbitMQ subscriptions`,
      );
    }
  }

  private async activate(channel: Channel, subscription: Subscription) {
    if (subscription.kind === 'queue') {
      const { queueName, handler } = subscription;
      await channel.assertQueue(queueName, { durable: true });
      await channel.prefetch(1);
      await this.startConsumer(channel, queueName, handler);
      return;
    }

    await this.activateExchange(channel, subscription);
  }

  private async activateExchange(
    channel: Channel,
    subscription: ExchangeSubscription,
  ) {
    const { exchangeName, exchangeType, bindingKey, durable, handler } =
      subscription;

    await channel.assertExchange(exchangeName, exchangeType, { durable });
    const { queue } = await channel.assertQueue('', {
      exclusive: true,
      durable: false,
      autoDelete: true,
    });
    await channel.bindQueue(queue, exchangeName, bindingKey ?? '');
    await this.startConsumer(channel, queue, handler);
  }

  private async startConsumer(
    channel: Channel,
    queue: string,
    handler: MessageHandler,
  ) {
    await channel.consume(queue, (rawMsg) => {
      if (rawMsg === null) return;
      void this.messages.processMessage(channel, rawMsg, handler);
    });
  }
}
