import { RedisService } from '@config/redis/redis.service';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { RabbitMQService } from 'src/config/rabbitmq/rabbitmq.service';
import { CodeRunnerService } from '../code-runner/code-runner.service';
import { SseCollabService } from './sse-collab.service';
import { TestCase } from '../types/eval.types';

interface JobData {
  jobId: string;
  code: string;
  language: string;
  testCases: TestCase[];
  roomId: string;
  token: string;
}

@Injectable()
export class EvalCollabWorker implements OnModuleInit {
  private readonly logger = new Logger(EvalCollabWorker.name);

  constructor(
    private readonly codeRunnerService: CodeRunnerService,
    private readonly rabbitMQService: RabbitMQService,
    private readonly sseCollab: SseCollabService,
    private readonly redisService: RedisService,
  ) {}

  async onModuleInit() {
    await this.rabbitMQService.consume('code-eval-collab', {
      handler: async (content) => {
        const { jobId, code, language, testCases, roomId } = content as JobData;

        this.logger.log(`Processing job ${jobId}`);

        this.sseCollab.publish(roomId, {
          data: { type: 'run_started', jobId },
        });

        const result = await this.codeRunnerService.eval({
          code,
          language,
          testCases,
        });

        this.logger.log(`Job ${jobId} finished: ${JSON.stringify(result)}`);

        this.sseCollab.publish(roomId, {
          data: { type: 'run_finished', result },
        });
      },
      onSuccess: async (content) => {
        const { roomId, token } = content as JobData;

        await this.redisService.release(roomId, token);
      },
      onRetry: (content, context) => {
        const { jobId } = content as JobData;
        const { retryCount, delaySeconds, error } = context;

        const message = error instanceof Error ? error.message : String(error);

        this.logger.warn(
          `Job ${jobId} scheduled for retry #${retryCount} in ${delaySeconds}s: ${message}`,
        );

        return Promise.resolve();
      },
      onFailure: async (content, error) => {
        const { jobId, roomId, token } = content as JobData;
        const message = error instanceof Error ? error.message : String(error);

        this.logger.error(`Job ${jobId} failed: ${message}`);

        try {
          this.sseCollab.publish(roomId, {
            data: { type: 'run_failed', error: message },
          });
        } finally {
          await this.redisService.release(roomId, token);
        }
      },
    });
  }
}
