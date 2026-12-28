import { Language, SuggestionStatus } from 'src/generated/prisma/enums';
import type { SuggestionBasePayload } from './suggestion-event.payload';
import type { SuggestionEvent } from './suggestion-event.types';

const isRecord = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== 'object' || value == null || Array.isArray(value)) {
    return false;
  }

  return true;
};

const isSuggestionBasePayload = (
  value: unknown,
): value is SuggestionBasePayload & Record<string, unknown> => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.suggestionId === 'string' &&
    value.suggestionId.trim().length > 0 &&
    typeof value.roomId === 'string' &&
    value.roomId.trim().length > 0 &&
    typeof value.authorId === 'string' &&
    value.authorId.trim().length > 0 &&
    typeof value.userId === 'string' &&
    value.userId.trim().length > 0 &&
    typeof value.version === 'number' &&
    Number.isInteger(value.version) &&
    value.version >= 1
  );
};

const isSuggestionEvent = (value: unknown): value is SuggestionEvent => {
  if (!isRecord(value)) {
    return false;
  }

  const { type, payload } = value;

  if (!isRecord(payload) || !isSuggestionBasePayload(payload)) {
    return false;
  }

  switch (type) {
    case 'room.suggestion.upserted':
      return (
        Object.values(Language).some(
          (language) => language === payload.language,
        ) && payload.status === SuggestionStatus.pending
      );

    case 'room.suggestion.approved':
      return payload.status === SuggestionStatus.approved;

    case 'room.suggestion.rejected':
      return payload.status === SuggestionStatus.rejected;

    case 'room.suggestion.deleted':
      return true;

    default:
      return false;
  }
};

export { isSuggestionEvent };
