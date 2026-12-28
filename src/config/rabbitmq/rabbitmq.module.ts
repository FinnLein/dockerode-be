import { Global, Module } from '@nestjs/common';
import { RabbitMQService } from './rabbitmq.service';
import { RabbitMQMessageService } from './rabbitmq-message.service';
import { RabbitMQSubscriptionsService } from './rabbitmq-subscriptions.service';
import { RabbitMQConnectionService } from './rabbitmq-connection.service';

@Global()
@Module({
  providers: [
    RabbitMQMessageService,
    RabbitMQSubscriptionsService,
    RabbitMQConnectionService,
    RabbitMQService,
  ],
  exports: [RabbitMQService],
})
export class RabbitMQModule {}
