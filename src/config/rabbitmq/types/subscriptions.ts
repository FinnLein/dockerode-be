import type {
  MessageHandler,
  SubscribeToExchangeInput,
} from './exchange-subscriptions';

interface QueueSubscription {
  kind: 'queue';
  queueName: string;
  handler: MessageHandler;
}

type ExchangeSubscription = SubscribeToExchangeInput & {
  kind: 'exchange';
};

type Subscription = QueueSubscription | ExchangeSubscription;

export type { QueueSubscription, ExchangeSubscription, Subscription };
