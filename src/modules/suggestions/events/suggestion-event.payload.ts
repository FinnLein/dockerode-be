import type { Language, SuggestionStatus } from 'src/generated/prisma/enums';

type SuggestionBasePayload = {
  suggestionId: string;
  roomId: string;
  authorId: string;
  userId: string;
  version: number;
};

type SuggestionUpsertedPayload = SuggestionBasePayload & {
  language: Language;
  status: Extract<SuggestionStatus, 'pending'>;
};

type SuggestionApprovedPayload = SuggestionBasePayload & {
  status: Extract<SuggestionStatus, 'approved'>;
};

type SuggestionRejectedPayload = SuggestionBasePayload & {
  status: Extract<SuggestionStatus, 'rejected'>;
};

type SuggestionDeletedPayload = SuggestionBasePayload;

export type {
  SuggestionApprovedPayload,
  SuggestionBasePayload,
  SuggestionDeletedPayload,
  SuggestionRejectedPayload,
  SuggestionUpsertedPayload,
};
