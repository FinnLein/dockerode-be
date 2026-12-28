import type { PrismaService } from '@config/prisma';
import { Language, SuggestionStatus } from 'src/generated/prisma/enums';

interface CreateSuggestionFixtureInput {
  authorId: string;
  roomId: string;
  baseCode?: string;
  suggestedCode?: string;
  status?: SuggestionStatus;
  language?: Language;
  version?: number;
}

const createSuggestionFixture = (
  prisma: PrismaService,
  input: CreateSuggestionFixtureInput,
) => {
  return prisma.suggestion.create({
    data: {
      baseCode: 'const value = 1',
      suggestedCode: 'const value = 2',
      status: SuggestionStatus.pending,
      language: Language.javascript,
      version: 1,
      ...input,
    },
  });
};

export { createSuggestionFixture };
