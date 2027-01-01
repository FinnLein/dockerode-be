import { Injectable, Logger } from '@nestjs/common';
import type { ConfirmChannel, Message } from 'amqplib';
import { PublishMessageInput } from './rabbitmq.types';
import { randomUUID } from 'node:crypto';
import { RabbitMQPublisherOverloadedError } from './rabbitmq-publisher-overloaded.error';

const MAX_IN_FLIGHT = 100;

@Injectable()
export class RabbitMQPublisherService {
  private readonly logger = new Logger(RabbitMQPublisherService.name);

  private readonly pendingPublishes = new Map<string, (error: Error) => void>();
  private readonly blockedChannels = new WeakSet<ConfirmChannel>();

  registerChannel(channel: ConfirmChannel): void {
    channel.on('return', (message: Message) => this.handleReturn(message));

    channel.on('drain', () => {
      this.blockedChannels.delete(channel);
    });
  }

  publish(input: PublishMessageInput) {
    const { channel, exchange, routingKey, buffer, options } = input;

    const messageId = randomUUID();

    return new Promise<void>((resolve, reject) => {
      if (this.pendingPublishes.size >= MAX_IN_FLIGHT) {
        throw new RabbitMQPublisherOverloadedError(
          `Достигнут лимит неподтверждённых публикаций RabbitMQ: ${MAX_IN_FLIGHT}`,
        );
      }

      if (this.blockedChannels.has(channel)) {
        throw new RabbitMQPublisherOverloadedError(
          'Буфер записи RabbitMQ переполнен. Ожидается событие drain.',
        );
      }

      this.pendingPublishes.set(messageId, reject);

      try {
        const canContinueWriting = channel.publish(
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

        if (!canContinueWriting) {
          this.blockedChannels.add(channel);
        }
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
