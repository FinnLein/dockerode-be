import type { SuggestionWithRelations } from '../suggestions.relation';

interface ResultSuccess {
  type: 'success';
  suggestion: SuggestionWithRelations;
}

interface ResultNotFound {
  type: 'not_found';
}

interface ResultVersionConflict {
  type: 'version_conflict';
}

interface ResultAlreadyReviewed {
  type: 'already_reviewed';
}

type ChangeStatusResult =
  | ResultSuccess
  | ResultNotFound
  | ResultVersionConflict
  | ResultAlreadyReviewed;

export type { ChangeStatusResult };
