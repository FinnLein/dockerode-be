import type {
  MessageHandler,
  SubscribeToExchangeInput,
} from './exchange-subscriptions';
import type { RetryContext } from './retry';

interface QueueMessageHandlers {
  handler: MessageHandler;

  onSuccess?: (content: unknown) => Promise<void>;

  onRetry?: (content: unknown, context: RetryContext) => Promise<void>;

  onFailure?: (content: unknown, error: unknown) => Promise<void>;
}

type QueueConsumerInput = MessageHandler | QueueMessageHandlers;

interface QueueSubscription extends QueueMessageHandlers {
  kind: 'queue';
  queueName: string;
}

type ExchangeSubscription = SubscribeToExchangeInput & {
  kind: 'exchange';
};

type Subscription = QueueSubscription | ExchangeSubscription;

export type {
  QueueSubscription,
  ExchangeSubscription,
  Subscription,
  QueueConsumerInput,
};
