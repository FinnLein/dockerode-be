import { Injectable, Logger } from '@nestjs/common';
import type { Channel, ConfirmChannel, ConsumeMessage } from 'amqplib';
import type { Subscription } from './types';
import { RabbitMQRetryPolicy } from './rabbitmq-retry.policy';
import { RabbitMQPublisherService } from './rabbitmq-publisher.service';

interface ProcessMessageInput {
  channel: ConfirmChannel;
  rawMsg: ConsumeMessage;
  subscription: Subscription;
}

@Injectable()
export class RabbitMQMessageService {
  private readonly logger = new Logger(RabbitMQMessageService.name);

  constructor(
    private readonly retryPolicy: RabbitMQRetryPolicy,
    private readonly publisher: RabbitMQPublisherService,
  ) {}

  async processMessage(input: ProcessMessageInput): Promise<void> {
    const { channel, rawMsg, subscription } = input;

    try {
      const content: unknown = JSON.parse(rawMsg.content.toString());

      await subscription.handler(content);
    } catch (error) {
      this.logError('Message processing failed', error);

      await this.handleProcessingError(input, error);

      return;
    }

    this.ackMessage(channel, rawMsg);
  }

  private ackMessage(channel: Channel, rawMsg: ConsumeMessage) {
    try {
      channel.ack(rawMsg);
    } catch (error) {
      this.logError('Message acknowledgement failed', error);
    }
  }

  private nackMessage(channel: Channel, rawMsg: ConsumeMessage) {
    try {
      channel.nack(rawMsg, false, false);
    } catch (error) {
      this.logError('Message rejection failed', error);
    }
  }

  private logError(context: string, error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    this.logger.error(`${context}: ${message}`);
  }

  private async handleProcessingError(
    input: ProcessMessageInput,
    error: unknown,
  ) {
    const { subscription, channel, rawMsg } = input;

    if (subscription.kind === 'exchange') {
      return this.nackMessage(channel, rawMsg);
    }

    const retryCount: unknown = rawMsg.properties.headers?.['retry-count'];

    const decision = this.retryPolicy.decide({
      queue: subscription.queueName,
      error,
      retryCount,
    });

    if (decision.action === 'reject') {
      this.logger.warn(
        `Message rejected: queue=${subscription.queueName}, reason=${decision.reason}`,
      );

      return this.nackMessage(channel, rawMsg);
    }

    try {
      await this.publisher.publish({
        channel,
        exchange: '',
        routingKey: decision.queue,
        buffer: rawMsg.content,
        options: {
          persistent: true,
          mandatory: true,
          headers: {
            'retry-count': decision.retryCount,
          },
        },
      });
    } catch (publishError) {
      this.logError(
        `Failed to schedule retry: queue=${subscription.queueName}, target=${decision.queue}`,
        publishError,
      );
      return this.nackMessage(channel, rawMsg);
    }

    this.ackMessage(channel, rawMsg);

    this.logger.log(
      `Retry scheduled: queue=${subscription.queueName}, target=${decision.queue}, retryCount=${decision.retryCount}`,
    );
  }
}
