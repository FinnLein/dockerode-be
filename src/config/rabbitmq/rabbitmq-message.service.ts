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

    let content: unknown;

    try {
      content = JSON.parse(rawMsg.content.toString());
    } catch (error) {
      this.logError('Parsing content failed', error);

      this.nackMessage(channel, rawMsg);
      return;
    }

    try {
      await subscription.handler(content);
    } catch (error) {
      this.logError('Message processing failed', error);

      await this.handleProcessingError(input, error, content);

      return;
    }

    this.ackMessage(channel, rawMsg);

    if (subscription.kind === 'queue') {
      const { onSuccess } = subscription;

      if (onSuccess) {
        await this.executeLifecycleCallback('onSuccess', () =>
          onSuccess(content),
        );
      }
    }
  }

  private async executeLifecycleCallback(
    name: string,
    callback: () => Promise<void>,
  ) {
    try {
      await callback();
    } catch (error) {
      this.logError(`Failed executing ${name}`, error);
    }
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
    content: unknown,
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

      this.nackMessage(channel, rawMsg);

      const onFailure = subscription.onFailure;
      if (onFailure) {
        await this.executeLifecycleCallback('onFailure', () =>
          onFailure(content, error),
        );
      }
      return;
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

    const onRetry = subscription.onRetry;

    if (onRetry) {
      await this.executeLifecycleCallback('onRetry', () =>
        onRetry(content, {
          error,
          retryCount: decision.retryCount,
          delaySeconds: decision.delaySeconds,
        }),
      );
    }
  }
}
