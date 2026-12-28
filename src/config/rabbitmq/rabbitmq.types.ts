type MessageHandler = (rawMsg: unknown) => Promise<void>;

interface BaseExchangeInput {
  exchangeName: string;
  durable: boolean;
  handler: MessageHandler;
}

interface FanoutExchangeInput extends BaseExchangeInput {
  exchangeType: 'fanout';
  bindingKey?: never;
}

interface TopicExchangeInput extends BaseExchangeInput {
  exchangeType: 'topic';
  bindingKey: string;
}

type SubscribeToExchangeInput = FanoutExchangeInput | TopicExchangeInput;

interface QueueSubscription {
  kind: 'queue';
  queueName: string;
  handler: MessageHandler;
}

type ExchangeSubscription = SubscribeToExchangeInput & {
  kind: 'exchange';
};

type Subscription = QueueSubscription | ExchangeSubscription;

export type {
  SubscribeToExchangeInput,
  Subscription,
  MessageHandler,
  QueueSubscription,
  ExchangeSubscription,
};
