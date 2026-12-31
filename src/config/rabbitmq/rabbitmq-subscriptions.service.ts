import { Injectable, Logger } from '@nestjs/common';
import type { Channel } from 'amqplib';
import { RabbitMQMessageService } from './rabbitmq-message.service';
import type {
  ExchangeSubscription,
  MessageHandler,
  Subscription,
} from './rabbitmq.types';

interface StartConsumerInput {
  channel: Channel;
  queue: string;
  handler: MessageHandler;
  prefetch: number;
}

const QUEUE_PREFETCH = 1;
const EXCHANGE_PREFETCH = 20;

@Injectable()
export class RabbitMQSubscriptionsService {
  private readonly logger = new Logger(RabbitMQSubscriptionsService.name);
  private readonly subscriptions: Subscription[] = [];

  private registrationChain: Promise<void> = Promise.resolve();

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

      await this.startConsumer({
        channel,
        queue: queueName,
        handler,
        prefetch: QUEUE_PREFETCH,
      });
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
    await this.startConsumer({
      channel,
      queue,
      handler,
      prefetch: EXCHANGE_PREFETCH,
    });
  }

  private async startConsumer(input: StartConsumerInput) {
    const { channel, queue, handler, prefetch } = input;

    return this.enqueueRegistration(async () => {
      await channel.prefetch(prefetch);

      await channel.consume(
        queue,
        (rawMsg) => {
          if (rawMsg === null) return;
          void this.messages.processMessage(channel, rawMsg, handler);
        },
        { noAck: false },
      );
    });
  }

  private enqueueRegistration(task: () => Promise<void>) {
    const result = this.registrationChain.then(task);

    this.registrationChain = result.catch(() => {});

    return result;
  }
}
