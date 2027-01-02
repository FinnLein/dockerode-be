import { Injectable, Logger } from '@nestjs/common';
import type { Channel, ConfirmChannel, ConsumeMessage } from 'amqplib';
import type { Subscription } from './types';

interface ProcessMessageInput {
  channel: ConfirmChannel;
  rawMsg: ConsumeMessage;
  subscription: Subscription;
}

@Injectable()
export class RabbitMQMessageService {
  private readonly logger = new Logger(RabbitMQMessageService.name);

  async processMessage(input: ProcessMessageInput): Promise<void> {
    const { channel, rawMsg, subscription } = input;

    try {
      const content: unknown = JSON.parse(rawMsg.content.toString());
      await subscription.handler(content);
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
