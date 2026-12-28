import { Injectable } from '@nestjs/common';
import type { SuggestionResponseDto } from './dto/suggestion-response.dto';
import type { SuggestionWithRelations } from './suggestions.relation';

@Injectable()
export class SuggestionsMapper {
  toSuggestionResponse(
    suggestion: SuggestionWithRelations,
  ): SuggestionResponseDto {
    const { author, ...rest } = suggestion;

    return {
      ...rest,
      userId: author.userId,
    };
  }

  toSuggestionResponseList(
    suggestions: SuggestionWithRelations[],
  ): SuggestionResponseDto[] {
    return suggestions.map((suggestion) =>
      this.toSuggestionResponse(suggestion),
    );
  }
}
