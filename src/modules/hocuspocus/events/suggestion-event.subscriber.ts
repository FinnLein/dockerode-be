import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { RabbitMQService } from 'src/config/rabbitmq';
import { isSuggestionEvent, SUGGESTION_EXCHANGE } from 'src/modules/suggestions/events';
import { HocuspocusService } from '../hocuspocus.service';

@Injectable()
export class SuggestionEventSubscriber implements OnModuleInit {
	private readonly logger = new Logger(SuggestionEventSubscriber.name)

	constructor(
		private readonly rabbitMQService: RabbitMQService,
		private readonly hocuspocusService: HocuspocusService
	) { }

	async onModuleInit(): Promise<void> {
		await this.rabbitMQService.subscribeToExchange(
			SUGGESTION_EXCHANGE,
			(rawMsg) => this.handleMessage(rawMsg)
		)
	}

	private async handleMessage(rawMsg: unknown) {
		if (!isSuggestionEvent(rawMsg)) {
			this.logger.warn(
				`Получено невалидное событие из exchange ${SUGGESTION_EXCHANGE}. Сообщение проигнорировано.`
			)

			return Promise.resolve()
		}

		this.hocuspocusService.broadcastSuggestionEvent(rawMsg)

		return Promise.resolve()
	}
}