import { Injectable } from '@nestjs/common';
import { RetryableMessageError } from './errors';
import { RetryDecision } from './types';

const RETRY_DELAYS = [2, 4, 8] as const;

const isValidRetryCount = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
};

interface RetryDecisionInput {
  queue: string;
  retryCount: unknown;
  error: unknown;
}

@Injectable()
export class RabbitMQRetryPolicy {
  decide(input: RetryDecisionInput): RetryDecision {
    const { queue, retryCount = 0, error } = input;

    if (!(error instanceof RetryableMessageError)) {
      return {
        action: 'reject',
        reason: 'non-retryable',
      };
    }

    if (!isValidRetryCount(retryCount)) {
      return {
        action: 'reject',
        reason: 'invalid-retry-count',
      };
    }

    if (retryCount >= RETRY_DELAYS.length) {
      return {
        action: 'reject',
        reason: 'retry-limit-exceeded',
      };
    }

    const nextRetryDelay = RETRY_DELAYS[retryCount];

    const queueName = `${queue}.retry.${nextRetryDelay}s`;

    return {
      action: 'retry',
      queue: queueName,
      retryCount: retryCount + 1,
      delaySeconds: nextRetryDelay,
    };
  }
}
