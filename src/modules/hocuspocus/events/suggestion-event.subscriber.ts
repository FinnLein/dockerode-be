import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { RabbitMQService } from 'src/config/rabbitmq';
import {
  isSuggestionEvent,
  SUGGESTION_EXCHANGE,
} from 'src/modules/suggestions/events';
import { HocuspocusService } from '../hocuspocus.service';

@Injectable()
export class SuggestionEventSubscriber implements OnModuleInit {
  private readonly logger = new Logger(SuggestionEventSubscriber.name);

  constructor(
    private readonly rabbitMQService: RabbitMQService,
    private readonly hocuspocusService: HocuspocusService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.rabbitMQService.subscribeToExchange({
      exchangeName: SUGGESTION_EXCHANGE,
      exchangeType: 'fanout',
      handler: (rawMsg) => this.handleMessage(rawMsg, SUGGESTION_EXCHANGE),
      durable: false,
    });

    await this.rabbitMQService.subscribeToExchange({
      exchangeName: 'dockerode.events',
      exchangeType: 'topic',
      bindingKey: 'room.suggestion.rejected',
      durable: true,
      handler: (rawMsg) => {
        this.logger.debug({
          source: 'cdc',
          event: rawMsg,
        });

        return this.handleMessage(rawMsg, 'dockerode.events');
      },
    });
  }

  private async handleMessage(rawMsg: unknown, exchangeName: string) {
    if (!isSuggestionEvent(rawMsg)) {
      this.logger.warn(
        `Получено невалидное событие из exchange ${exchangeName}. Сообщение проигнорировано.`,
      );

      return Promise.resolve();
    }

    this.hocuspocusService.broadcastSuggestionEvent(rawMsg);

    return Promise.resolve();
  }
}
