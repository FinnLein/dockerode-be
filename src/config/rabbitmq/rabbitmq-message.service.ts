import { Injectable, Logger } from '@nestjs/common';
import type { Channel, ConsumeMessage } from 'amqplib';
import type { MessageHandler } from './rabbitmq.types';

@Injectable()
export class RabbitMQMessageService {
  private readonly logger = new Logger(RabbitMQMessageService.name);

  async processMessage(
    channel: Channel,
    rawMsg: ConsumeMessage,
    handler: MessageHandler,
  ): Promise<void> {
    try {
      const content: unknown = JSON.parse(rawMsg.content.toString());
      await handler(content);
    } catch (error) {
      this.logError('Message processing failed', error);
      this.nackMessage(channel, rawMsg);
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
}
