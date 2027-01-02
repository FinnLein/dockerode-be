import type { ConfirmChannel, Options } from 'amqplib';

interface PublishMessageInput {
  channel: ConfirmChannel;
  exchange: string;
  routingKey: string;
  buffer: Buffer;
  options: Omit<Options.Publish, 'messageId'>;
}

export type { PublishMessageInput };
