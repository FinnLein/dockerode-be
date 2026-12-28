import type { SuggestionStatus } from 'src/generated/prisma/enums';

interface ChangeStatusInput {
  userId: string;
  roomId: string;
  suggestionId: string;
  expectedVersion: number;
  status: Exclude<SuggestionStatus, 'pending'>;
}

export type { ChangeStatusInput };
