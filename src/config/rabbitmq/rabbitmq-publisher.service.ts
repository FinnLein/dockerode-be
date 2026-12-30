import { Injectable, Logger } from '@nestjs/common';
import type { ConfirmChannel, Message } from 'amqplib';
import { PublishMessageInput } from './rabbitmq.types';
import { randomUUID } from 'node:crypto';

@Injectable()
export class RabbitMQPublisherService {
  private readonly logger = new Logger(RabbitMQPublisherService.name);

  private readonly pendingPublishes = new Map<string, (error: Error) => void>();

  registerChannel(channel: ConfirmChannel): void {
    channel.on('return', (message: Message) => this.handleReturn(message));
  }

  publish(input: PublishMessageInput) {
    const { channel, exchange, routingKey, buffer, options } = input;

    const messageId = randomUUID();

    return new Promise<void>((resolve, reject) => {
      this.pendingPublishes.set(messageId, reject);

      try {
        channel.publish(
          exchange,
          routingKey,
          buffer,
          {
            ...options,
            messageId,
          },
          (error: Error | null) => {
            const wasPending = this.pendingPublishes.delete(messageId);

            if (!wasPending) {
              return;
            }

            if (error) {
              reject(error);

              return;
            }

            resolve();
          },
        );
      } catch (rawError) {
        const error =
          rawError instanceof Error ? rawError : new Error(String(rawError));

        this.pendingPublishes.delete(messageId);

        reject(error);
      }
    });
  }

  private handleReturn(message: Message): void {
    const messageId: unknown = message.properties.messageId;

    if (typeof messageId !== 'string' || !messageId.trim()) {
      this.logger.warn('Возвращено сообщение без корректного messageId');
      return;
    }

    const reject = this.pendingPublishes.get(messageId);

    if (!reject) {
      this.logger.warn(
        `Не найдена ожидающая публикация: messageId=${messageId}`,
      );
      return;
    }

    this.pendingPublishes.delete(messageId);

    const { exchange, routingKey } = message.fields;

    reject(
      new Error(
        `Сообщение не удалось маршрутизировать: messageId=${messageId}, exchange=${exchange}, routingKey=${routingKey}`,
      ),
    );
  }
}
