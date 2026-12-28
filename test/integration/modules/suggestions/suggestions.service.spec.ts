import { ConflictException } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import type { TestingModule } from '@nestjs/testing';
import { Test } from '@nestjs/testing';
import { OutboxService } from 'src/config/outbox';
import { DatabaseClient, PrismaService } from 'src/config/prisma';
import { PrismaModule } from 'src/config/prisma/prisma.module';
import { TransactionManager } from 'src/config/prisma/transaction/transaction-manager';
import {
  RabbitMQConnectionService,
  RabbitMQModule,
  RabbitMQService,
} from 'src/config/rabbitmq';
import { SuggestionsModule, SuggestionsService } from 'src/modules/suggestions';
import { SuggestionEventPublisher } from 'src/modules/suggestions/events';
import { createPendingSuggestionFixture } from 'test/fixtures';
import { TestDatabase } from 'test/integration/setup/test-database';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

describe('SuggestionsService — Transactional Outbox', () => {
  const testDatabase = new TestDatabase();

  const publisher = {
    publish: vi.fn().mockResolvedValue(undefined),
  };

  const rabbitMQ = {
    publish: vi.fn().mockResolvedValue(undefined),
    consume: vi.fn().mockResolvedValue(undefined),
    broadcast: vi.fn().mockResolvedValue(undefined),
    subscribeToExchange: vi.fn().mockResolvedValue(undefined),
  };

  const rabbitMQConnection = {
    onModuleInit: vi.fn().mockResolvedValue(undefined),
    onModuleDestroy: vi.fn().mockResolvedValue(undefined),
  };

  let module: TestingModule;
  let prisma: PrismaService;
  let service: SuggestionsService;
  let outboxService: OutboxService;
  let transactionManager: TransactionManager;

  beforeAll(async () => {
    await testDatabase.start();

    prisma = testDatabase.getPrisma();

    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        PrismaModule,
        RabbitMQModule,
        SuggestionsModule,
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(RabbitMQConnectionService)
      .useValue(rabbitMQConnection)
      .overrideProvider(RabbitMQService)
      .useValue(rabbitMQ)
      .overrideProvider(SuggestionEventPublisher)
      .useValue(publisher)
      .compile();

    service = module.get(SuggestionsService);
    outboxService = module.get(OutboxService);
    transactionManager = module.get(TransactionManager);
  }, 120_000);

  beforeEach(async () => {
    vi.clearAllMocks();

    await testDatabase.clean();
  });

  afterAll(async () => {
    try {
      await module?.close();
    } finally {
      await testDatabase.stop();
    }
  });

  const arrange = async () => {
    const { owner, room, suggestion } =
      await createPendingSuggestionFixture(prisma);

    const input = {
      userId: owner.id,
      roomId: room.id,
      suggestionId: suggestion.id,
      expectedVersion: suggestion.version,
    };

    const getPersistedSuggestion = () =>
      prisma.suggestion.findUniqueOrThrow({
        where: { id: suggestion.id },
      });

    return {
      input,
      suggestion,
      getPersistedSuggestion,
    };
  };

  it('should persist rejected suggestion and outbox event', async () => {
    const { input, suggestion, getPersistedSuggestion } = await arrange();

    await service.rejectSuggestion(input);

    const persistedSuggestion = await getPersistedSuggestion();

    const messages = await prisma.outboxMessage.findMany();

    const expectedEvent = {
      type: 'room.suggestion.rejected',
      payload: {
        suggestionId: suggestion.id,
        roomId: input.roomId,
        authorId: suggestion.authorId,
        userId: suggestion.userId,
        version: suggestion.version,
        status: 'rejected',
      },
    };

    expect(persistedSuggestion.status).toBe('rejected');

    expect(messages).toHaveLength(1);

    expect(messages[0]).toMatchObject({
      aggregateType: 'suggestion',
      aggregateId: suggestion.id,
      type: expectedEvent.type,
    });

    expect(messages[0].payload).toEqual(expectedEvent.payload);
    expect(publisher.publish).not.toHaveBeenCalled();
  });

  it('should rollback suggestion when outbox append fails', async () => {
    const { input, getPersistedSuggestion } = await arrange();

    const error = new Error('Outbox append failed');

    const appendSpy = vi
      .spyOn(outboxService, 'append')
      .mockRejectedValueOnce(error);

    await expect(service.rejectSuggestion(input)).rejects.toThrow(
      error.message,
    );

    expect(appendSpy).toHaveBeenCalledTimes(1);

    const persistedSuggestion = await getPersistedSuggestion();

    expect(persistedSuggestion.status).toBe('pending');
    expect(await prisma.outboxMessage.count()).toBe(0);
    expect(publisher.publish).not.toHaveBeenCalled();
  });

  it('should rollback suggestion and outbox after successful append', async () => {
    const { input, getPersistedSuggestion } = await arrange();

    const error = new Error('Transaction aborted');

    let messagesInsideTransaction: number | undefined;

    const append = outboxService.append.bind(outboxService);

    vi.spyOn(outboxService, 'append').mockImplementationOnce(async (event) => {
      const message = await append(event);

      messagesInsideTransaction = await module
        .get(DatabaseClient)
        .transactionClient.outboxMessage.count();

      return message;
    });

    await expect(
      transactionManager.run(async () => {
        await service.rejectSuggestion(input);

        throw error;
      }),
    ).rejects.toThrow(error.message);

    const persistedSuggestion = await getPersistedSuggestion();

    expect(messagesInsideTransaction).toBe(1);
    expect(persistedSuggestion.status).toBe('pending');
    expect(await prisma.outboxMessage.count()).toBe(0);
    expect(publisher.publish).not.toHaveBeenCalled();
  });

  it('should not persist outbox event on version conflict', async () => {
    const { input, getPersistedSuggestion } = await arrange();

    const appendSpy = vi.spyOn(outboxService, 'append');

    await expect(
      service.rejectSuggestion({
        ...input,
        expectedVersion: input.expectedVersion + 1,
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    const persistedSuggestion = await getPersistedSuggestion();

    expect(persistedSuggestion.status).toBe('pending');
    expect(persistedSuggestion.version).toBe(input.expectedVersion);

    expect(appendSpy).not.toHaveBeenCalled();
    expect(await prisma.outboxMessage.count()).toBe(0);
    expect(publisher.publish).not.toHaveBeenCalled();
  });
});
