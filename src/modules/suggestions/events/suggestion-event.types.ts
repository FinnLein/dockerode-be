import type {
  SuggestionApprovedPayload,
  SuggestionDeletedPayload,
  SuggestionRejectedPayload,
  SuggestionUpsertedPayload,
} from './suggestion-event.payload';

interface SuggestionUpsertedEvent {
  type: 'room.suggestion.upserted';
  payload: SuggestionUpsertedPayload;
}

interface SuggestionApprovedEvent {
  type: 'room.suggestion.approved';
  payload: SuggestionApprovedPayload;
}

interface SuggestionRejectedEvent {
  type: 'room.suggestion.rejected';
  payload: SuggestionRejectedPayload;
}

interface SuggestionDeletedEvent {
  type: 'room.suggestion.deleted';
  payload: SuggestionDeletedPayload;
}

type SuggestionEvent =
  | SuggestionApprovedEvent
  | SuggestionUpsertedEvent
  | SuggestionDeletedEvent
  | SuggestionRejectedEvent;

export type {
  SuggestionApprovedEvent,
  SuggestionDeletedEvent,
  SuggestionEvent,
  SuggestionRejectedEvent,
  SuggestionUpsertedEvent,
};
