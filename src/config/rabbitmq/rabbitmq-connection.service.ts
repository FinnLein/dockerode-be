import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ConfirmChannel,
  connect,
  type Channel,
  type ChannelModel,
} from 'amqplib';
import { RabbitMQSubscriptionsService } from './rabbitmq-subscriptions.service';
import { RabbitMQPublisherService } from './rabbitmq-publisher.service';

@Injectable()
export class RabbitMQConnectionService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(RabbitMQConnectionService.name);
  private connection: ChannelModel | null = null;
  private channel: ConfirmChannel | null = null;
  private connecting: Promise<void> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isShuttingDown = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly subscriptions: RabbitMQSubscriptionsService,
    private readonly publisher: RabbitMQPublisherService,
  ) {}

  async onModuleInit() {
    await this.connect();
  }

  async onModuleDestroy() {
    this.isShuttingDown = true;
    this.cancelReconnect();

    await this.connecting?.catch(() => undefined);

    const connection = this.connection;

    this.channel = null;
    this.connection = null;

    await connection?.close().catch(() => undefined);

    this.logger.log('RabbitMQ connection service stopped');
  }

  getChannel(): ConfirmChannel {
    if (!this.channel) {
      throw new Error('RabbitMQ channel is not initialized');
    }
    return this.channel;
  }

  private connect(): Promise<void> {
    if (this.isShuttingDown) return Promise.resolve();
    if (this.connecting) return this.connecting;
    if (this.connection && this.channel) return Promise.resolve();

    this.cancelReconnect();
    this.connecting = this.establishConnection().finally(() => {
      this.connecting = null;
    });
    return this.connecting;
  }

  private async establishConnection(): Promise<void> {
    let connection: ChannelModel | null = null;
    let channel: ConfirmChannel | null = null;
    const url = this.configService.get<string>(
      'RABBITMQ_URL',
      'amqp://user:pass@localhost:5672',
    );

    try {
      connection = await connect(url);
      connection.on('error', (err) => {
        this.logger.error(`RabbitMQ connection error: ${err.message}`);
      });

      channel = await connection.createConfirmChannel();
      channel.on('error', (err) => {
        this.logger.error(`RabbitMQ channel error: ${err.message}`);
      });

      this.publisher.registerChannel(channel);

      await this.subscriptions.restore(channel);

      this.connection = connection;
      this.channel = channel;

      const activeConnection = connection;
      const activeChannel = channel;

      activeConnection.on('close', () => {
        this.handleConnectionClose(activeConnection);
      });

      activeChannel.on('close', () => {
        void this.handleChannelClose(activeConnection, activeChannel);
      });

      this.logger.log('Connected to RabbitMQ');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      this.logger.error(`Failed to connect to RabbitMQ: ${message}`);

      await channel?.close().catch(() => undefined);
      await connection?.close().catch(() => undefined);

      throw error;
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer || this.connecting || this.isShuttingDown) return;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.tryReconnect();
    }, 5000);
    this.logger.warn('RabbitMQ reconnect scheduled in 5s');
  }

  private tryReconnect() {
    this.connect().catch((error) => {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`RabbitMQ reconnect failed: ${message}`);
      this.scheduleReconnect();
    });
  }

  private cancelReconnect() {
    if (!this.reconnectTimer) return;

    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  private async handleChannelClose(connection: ChannelModel, channel: Channel) {
    if (this.connection !== connection || this.channel !== channel) {
      return;
    }

    this.channel = null;

    this.logger.warn('RabbitMQ channel closed');

    try {
      await connection.close();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      this.logger.error(`Failed to close RabbitMQ connection: ${message}`);

      this.handleConnectionClose(connection);
    }
  }

  private handleConnectionClose(connection: ChannelModel) {
    if (this.connection !== connection) return;

    this.connection = null;
    this.channel = null;
    this.logger.warn('RabbitMQ connection closed');
    this.scheduleReconnect();
  }
}
