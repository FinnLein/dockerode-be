import { Global, Module } from '@nestjs/common';
import { RabbitMQService } from './rabbitmq.service';
import { RabbitMQMessageService } from './rabbitmq-message.service';
import { RabbitMQSubscriptionsService } from './rabbitmq-subscriptions.service';
import { RabbitMQConnectionService } from './rabbitmq-connection.service';
import { RabbitMQPublisherService } from './rabbitmq-publisher.service';
import { RabbitMQRetryPolicy } from './rabbitmq-retry.policy';

@Global()
@Module({
  providers: [
    RabbitMQMessageService,
    RabbitMQSubscriptionsService,
    RabbitMQConnectionService,
    RabbitMQPublisherService,
    RabbitMQRetryPolicy,
    RabbitMQService,
  ],
  exports: [RabbitMQService],
})
export class RabbitMQModule {}
