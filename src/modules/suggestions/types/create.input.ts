import type { Language } from 'src/generated/prisma/enums';

interface CreateInput {
  authorId: string;
  roomId: string;
  baseCode: string;
  suggestedCode: string;
  language: Language;
}

export type { CreateInput };
