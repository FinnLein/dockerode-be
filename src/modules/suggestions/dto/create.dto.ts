import { IsEnum, IsString } from 'class-validator';
import { Language } from 'src/generated/prisma/client';

export class CreateOrReplaceSuggestionDto {
  @IsString({
    message: 'Исходный код должен быть строкой',
  })
  baseCode: string;

  @IsString({
    message: 'Предложенный код должен быть строкой',
  })
  suggestedCode: string;

  @IsEnum(Language, {
    message: `Недопустимый язык программирования. Допустимые значения: ${Object.values(Language).join(', ')}`,
  })
  language: Language;
}
