import { IsInt, Max, Min } from 'class-validator';

export class ReviewSuggestionDto {
  @IsInt({
    message: 'Версия предложения должна быть целым числом.',
  })
  @Min(1, {
    message: 'Версия предложения должна быть не меньше 1.',
  })
  @Max(2147483647, {
    message: 'Версия предложения превышает допустимое значение.',
  })
  expectedVersion: number;
}
