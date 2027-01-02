import { describe, expect, it } from 'vitest';
import { NonRetryableMessageError, RetryableMessageError } from './errors';
import { RabbitMQRetryPolicy } from './rabbitmq-retry.policy';

describe('RabbitMQRetryPolicy', () => {
  const policy = new RabbitMQRetryPolicy();

  describe('Планирование повторных попыток', () => {
    it('должен считать отсутствующий retryCount равным нулю', () => {
      const result = policy.decide({
        queue: 'code-eval',
        retryCount: undefined,
        error: new RetryableMessageError('Docker unavailable'),
      });

      expect(result).toEqual({
        action: 'retry',
        queue: 'code-eval.retry.2s',
        retryCount: 1,
        delaySeconds: 2,
      });
    });

    describe.each(['code-eval', 'code-eval-collab'])('Очередь %s', (queue) => {
      it.each([
        {
          retryCount: 0,
          expectedDelay: 2,
          expectedRetryCount: 1,
        },
        {
          retryCount: 1,
          expectedDelay: 4,
          expectedRetryCount: 2,
        },
        {
          retryCount: 2,
          expectedDelay: 8,
          expectedRetryCount: 3,
        },
      ])(
        'должен запланировать повтор через $expectedDelay секунд при retryCount=$retryCount',
        ({ retryCount, expectedDelay, expectedRetryCount }) => {
          const result = policy.decide({
            queue,
            retryCount,
            error: new RetryableMessageError('Docker unavailable'),
          });

          expect(result).toEqual({
            action: 'retry',
            queue: `${queue}.retry.${expectedDelay}s`,
            retryCount: expectedRetryCount,
            delaySeconds: expectedDelay,
          });
        },
      );
    });
  });

  describe('Исчерпание лимита повторных попыток', () => {
    it.each([3, 4, 10, 100])(
      'должен отклонять сообщение при retryCount=%i',
      (retryCount) => {
        const result = policy.decide({
          queue: 'code-eval',
          retryCount,
          error: new RetryableMessageError('Docker unavailable'),
        });

        expect(result).toEqual({
          action: 'reject',
          reason: 'retry-limit-exceeded',
        });
      },
    );
  });

  describe('Валидация retryCount', () => {
    it.each([
      { retryCount: -1 },
      { retryCount: -100 },
      { retryCount: 1.5 },
      { retryCount: NaN },
      { retryCount: Infinity },
      { retryCount: -Infinity },
      { retryCount: null },
      { retryCount: '2' },
      { retryCount: '' },
      { retryCount: true },
      { retryCount: false },
      { retryCount: {} },
    ])(
      'должен отклонять сообщение с некорректным retryCount=$retryCount',
      ({ retryCount }) => {
        const result = policy.decide({
          queue: 'code-eval',
          retryCount,
          error: new RetryableMessageError('Docker unavailable'),
        });

        expect(result).toEqual({
          action: 'reject',
          reason: 'invalid-retry-count',
        });
      },
    );
  });

  describe('Классификация ошибок', () => {
    it.each([
      {
        name: 'NonRetryableMessageError',
        error: new NonRetryableMessageError('Invalid payload'),
      },
      {
        name: 'Error',
        error: new Error('Unknown error'),
      },
      {
        name: 'TypeError',
        error: new TypeError('Unexpected type'),
      },
      {
        name: 'SyntaxError',
        error: new SyntaxError('Invalid JSON'),
      },
    ])('не должен планировать повторную попытку для $name', ({ error }) => {
      const result = policy.decide({
        queue: 'code-eval',
        retryCount: 0,
        error,
      });

      expect(result).toEqual({
        action: 'reject',
        reason: 'non-retryable',
      });
    });
  });

  describe('Приоритет классификации ошибок', () => {
    it('должен проверять тип ошибки до валидации retryCount', () => {
      const result = policy.decide({
        queue: 'code-eval',
        retryCount: -1,
        error: new NonRetryableMessageError('Invalid payload'),
      });

      expect(result).toEqual({
        action: 'reject',
        reason: 'non-retryable',
      });
    });
  });
});
