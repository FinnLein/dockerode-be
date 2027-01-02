interface RetryAction {
  action: 'retry';
  queue: string;
  retryCount: number;
}

interface RejectAction {
  action: 'reject';
  reason: 'non-retryable' | 'retry-limit-exceeded' | 'invalid-retry-count';
}

type RetryDecision = RetryAction | RejectAction;

export type { RetryDecision };
