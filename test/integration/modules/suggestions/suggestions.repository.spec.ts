import type { PrismaService } from 'src/config/prisma';
import { DatabaseClient } from 'src/config/prisma';
import { TransactionContext } from 'src/config/prisma/transaction/transaction-context';
import { Language, SuggestionStatus } from 'src/generated/prisma/enums';
import { SuggestionsRepository } from 'src/modules/suggestions';
import {
  createRoomFixture,
  createRoomMemberFixture,
  createSuggestionFixture,
  createTaskFixture,
  createUserFixture,
} from 'test/fixtures';
import { TestDatabase } from 'test/integration/setup/test-database';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

describe('SuggestionsRepository', () => {
  const testDatabase = new TestDatabase();

  let prisma: PrismaService;
  let database: DatabaseClient;
  let context: TransactionContext;
  let suggestionsRepository: SuggestionsRepository;

  let authorId: string;
  let roomId: string;

  beforeAll(async () => {
    await testDatabase.start();

    prisma = testDatabase.getPrisma();
    context = new TransactionContext();
    database = new DatabaseClient(context, prisma);
    suggestionsRepository = new SuggestionsRepository(database);
  });

  beforeEach(async () => {
    await testDatabase.clean();

    const owner = await createUserFixture(prisma);
    const user = await createUserFixture(prisma);
    const task = await createTaskFixture(prisma);

    const room = await createRoomFixture(prisma, {
      ownerId: owner.id,
      taskId: task.id,
    });

    const member = await createRoomMemberFixture(prisma, {
      roomId: room.id,
      userId: user.id,
    });

    authorId = member.id;
    roomId = room.id;
  });

  afterAll(async () => {
    await testDatabase.stop();
  });

  it('должен создавать новое предложение при его отсутствии', async () => {
    const baseCode = 'const value = 1';
    const suggestedCode = 'const value = 2';
    const language = Language.javascript;

    await suggestionsRepository.createOrReplace({
      baseCode,
      suggestedCode,
      language,
      roomId,
      authorId,
    });

    const suggestion = await prisma.suggestion.findUnique({
      where: {
        authorId,
      },
    });

    const suggestionCount = await prisma.suggestion.count();

    expect(suggestion).toMatchObject({
      authorId,
      roomId,
      baseCode,
      suggestedCode,
      language,
      version: 1,
      status: SuggestionStatus.pending,
    });

    expect(suggestionCount).toBe(1);
  });

  it('должен заменять существующее предложение с увеличением версии и сбросом статуса', async () => {
    const suggestion = await createSuggestionFixture(prisma, {
      authorId,
      roomId,
      baseCode: 'const value = 1',
      suggestedCode: 'const value = 2',
      language: Language.javascript,
      version: 5,
      status: SuggestionStatus.rejected,
    });

    const newBaseCode = 'value = 2';
    const newSuggestedCode = 'value = 3';
    const newLanguage = Language.python;

    await suggestionsRepository.createOrReplace({
      authorId,
      roomId,
      baseCode: newBaseCode,
      suggestedCode: newSuggestedCode,
      language: newLanguage,
    });

    const foundSuggestion = await prisma.suggestion.findUnique({
      where: {
        authorId,
      },
    });

    const suggestionCount = await prisma.suggestion.count();

    expect(foundSuggestion).toMatchObject({
      id: suggestion.id,
      authorId,
      roomId,
      baseCode: newBaseCode,
      suggestedCode: newSuggestedCode,
      language: newLanguage,
      version: 6,
      status: SuggestionStatus.pending,
    });

    expect(suggestionCount).toBe(1);
  });

  it('должен заменять предложение одного автора, не изменяя предложения других авторов', async () => {
    const secondUser = await createUserFixture(prisma);

    const secondMember = await createRoomMemberFixture(prisma, {
      roomId,
      userId: secondUser.id,
    });

    const firstSuggestion = await createSuggestionFixture(prisma, {
      authorId,
      roomId,
    });

    const secondSuggestion = await createSuggestionFixture(prisma, {
      authorId: secondMember.id,
      roomId,
      baseCode: 'const value = 10',
      suggestedCode: 'const value = 20',
    });

    const newSuggestedCode = 'const value = 100';

    await suggestionsRepository.createOrReplace({
      authorId,
      roomId,
      baseCode: firstSuggestion.baseCode,
      suggestedCode: newSuggestedCode,
      language: firstSuggestion.language,
    });

    const foundFirstSuggestion = await prisma.suggestion.findUnique({
      where: { authorId },
    });

    const foundSecondSuggestion = await prisma.suggestion.findUnique({
      where: { authorId: secondMember.id },
    });

    const suggestionCount = await prisma.suggestion.count();

    expect(foundFirstSuggestion).toMatchObject({
      ...firstSuggestion,
      suggestedCode: newSuggestedCode,
      version: 2,
      status: SuggestionStatus.pending,
    });

    expect(foundSecondSuggestion).toEqual(secondSuggestion);
    expect(suggestionCount).toBe(2);
  });

  it('должен каскадно удалять предложение при удалении его автора из комнаты', async () => {
    const suggestion = await createSuggestionFixture(prisma, {
      authorId,
      roomId,
    });

    const secondUser = await createUserFixture(prisma);

    const secondMember = await createRoomMemberFixture(prisma, {
      roomId,
      userId: secondUser.id,
    });

    const secondSuggestion = await createSuggestionFixture(prisma, {
      authorId: secondMember.id,
      roomId,
    });

    await prisma.roomMember.delete({
      where: { id: authorId },
    });

    const foundSuggestion = await prisma.suggestion.findUnique({
      where: { id: suggestion.id },
    });

    const foundSecondSuggestion = await prisma.suggestion.findUnique({
      where: { id: secondSuggestion.id },
    });

    const suggestionCount = await prisma.suggestion.count();

    expect(foundSuggestion).toBeNull();
    expect(foundSecondSuggestion).toEqual(secondSuggestion);
    expect(suggestionCount).toBe(1);
  });
});
