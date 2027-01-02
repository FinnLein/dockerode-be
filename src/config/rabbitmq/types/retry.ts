interface RetryAction {
  action: 'retry';
  queue: string;
  retryCount: number;
  delaySeconds: number;
}

interface RejectAction {
  action: 'reject';
  reason: 'non-retryable' | 'retry-limit-exceeded' | 'invalid-retry-count';
}

interface RetryContext {
  retryCount: number;
  delaySeconds: number;
  error: unknown;
}

type RetryDecision = RetryAction | RejectAction;

export type { RetryDecision, RetryContext };
