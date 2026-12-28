import type { Prisma } from 'src/generated/prisma/client';

const suggestionInclude = {
  author: {
    select: {
      userId: true,
    },
  },
} satisfies Prisma.SuggestionInclude;

type SuggestionWithRelations = Prisma.SuggestionGetPayload<{
  include: typeof suggestionInclude;
}>;

export type { SuggestionWithRelations };

export { suggestionInclude };
