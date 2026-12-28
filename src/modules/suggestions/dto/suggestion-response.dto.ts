import { ApiProperty } from '@nestjs/swagger';
import { Language, SuggestionStatus } from 'src/generated/prisma/enums';

export class SuggestionResponseDto {
  @ApiProperty({
    example: 'b92f2d0d-fb3b-4765-8298-263a05ffcdad',
    description: 'Уникальный идентификатор предложения (UUID)',
  })
  id: string;

  @ApiProperty({
    example: '75c14669-44dd-4812-b5ea-9e81191cc958',
    description:
      'Идентификатор участника комнаты, создавшего предложение (RoomMember ID)',
  })
  authorId: string;

  @ApiProperty({
    example: 'c82f2d0d-fb3b-4765-8298-263a05ffcdad',
    description: 'Идентификатор пользователя, создавшего предложение (User ID)',
  })
  userId: string;

  @ApiProperty({
    example: 'a1b2c3d4-e5f6-7890-1234-567890abcdef',
    description: 'Идентификатор комнаты, к которой относится предложение',
  })
  roomId: string;

  @ApiProperty({
    example: 'function sum(a, b) {\n  return 0;\n}',
    description: 'Исходный код на момент создания черновика предложения',
  })
  baseCode: string;

  @ApiProperty({
    example: 'function sum(a, b) {\n  return a + b;\n}',
    description: 'Код, предложенный участником комнаты',
  })
  suggestedCode: string;

  @ApiProperty({
    enum: SuggestionStatus,
    enumName: 'SuggestionStatus',
    example: SuggestionStatus.pending,
    description: 'Текущий статус рассмотрения предложения',
  })
  status: SuggestionStatus;

  @ApiProperty({
    enum: Language,
    enumName: 'Language',
    example: Language.javascript,
    description: 'Язык программирования предложенного решения',
  })
  language: Language;

  @ApiProperty({
    example: 1,
    minimum: 1,
    description:
      'Версия предложения. Увеличивается при каждой замене предложения автором и используется для оптимистической блокировки при рассмотрении',
  })
  version: number;

  @ApiProperty({
    example: '2026-12-08T15:49:00.000Z',
    description: 'Дата и время первоначального создания предложения',
  })
  createdAt: Date;
}
