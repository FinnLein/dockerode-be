import { RabbitMQService } from '@config/rabbitmq';
import { RedisService } from '@config/redis/redis.service';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { CodeRunnerService } from './code-runner/code-runner.service';
import { SseService } from './sse.service';
import { TestCase } from './types/eval.types';

interface JobData {
  jobId: string;
  code: string;
  language: string;
  testCases: TestCase[];
  lockKey: string;
  lockToken: string;
}

@Injectable()
export class EvalWorker implements OnModuleInit {
  private readonly logger = new Logger(EvalWorker.name);

  constructor(
    private readonly codeRunnerService: CodeRunnerService,
    private readonly rabbitMQService: RabbitMQService,
    private readonly redisService: RedisService,
    private readonly sseService: SseService,
  ) {}

  async onModuleInit() {
    await this.rabbitMQService.consume('code-eval', {
      handler: async (content) => {
        const { jobId, code, language, testCases } = content as JobData;

        this.logger.log(`Processing job ${jobId}`);

        this.sseService.publish(jobId, {
          data: { type: 'run_started', jobId },
        });

        const result = await this.codeRunnerService.eval({
          code,
          language,
          testCases,
        });

        this.logger.log(`Job ${jobId} finished: ${JSON.stringify(result)}`);

        this.sseService.publish(jobId, {
          data: { type: 'run_finished', result },
        });
      },
      onSuccess: async (content) => {
        const { lockKey, lockToken } = content as JobData;

        await this.redisService.release(lockKey, lockToken);
      },
      onRetry: (content, context) => {
        const { jobId } = content as JobData;
        const { retryCount, error, delaySeconds } = context;

        const message = error instanceof Error ? error.message : String(error);

        this.logger.warn(
          `Job ${jobId} scheduled for retry #${retryCount} in ${delaySeconds}s: ${message}`,
        );

        return Promise.resolve();
      },
      onFailure: async (content, error) => {
        const { jobId, lockKey, lockToken } = content as JobData;

        const message = error instanceof Error ? error.message : String(error);
        this.logger.error(`Job ${jobId} failed: ${message}`);

        try {
          this.sseService.publish(jobId, {
            data: { type: 'run_failed', error: message },
          });
        } finally {
          await this.redisService.release(lockKey, lockToken);
        }
      },
    });
  }
}
