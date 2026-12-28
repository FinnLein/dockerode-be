import { DatabaseClient } from '@config/prisma';
import { Injectable } from '@nestjs/common';
import { Prisma, SuggestionStatus } from 'src/generated/prisma/client';
import {
  suggestionInclude,
  SuggestionWithRelations,
} from './suggestions.relation';
import { ChangeStatusInput, ChangeStatusResult, CreateInput } from './types';

@Injectable()
export class SuggestionsRepository {
  constructor(private readonly database: DatabaseClient) {}

  async findAllByRoomId(roomId: string): Promise<SuggestionWithRelations[]> {
    return this.database.client.suggestion.findMany({
      where: {
        roomId,
      },
      include: {
        ...suggestionInclude,
      },
    });
  }

  async find(
    suggestionId: string,
    roomId: string,
  ): Promise<SuggestionWithRelations | null> {
    return this.database.client.suggestion.findUnique({
      where: {
        id: suggestionId,
        roomId,
      },
      include: {
        ...suggestionInclude,
      },
    });
  }

  async createOrReplace(data: CreateInput): Promise<SuggestionWithRelations> {
    const { baseCode, suggestedCode, language, authorId } = data;

    return this.database.client.suggestion.upsert({
      where: {
        authorId,
      },
      create: {
        ...data,
      },
      update: {
        baseCode,
        suggestedCode,
        language,
        version: { increment: 1 },
        status: SuggestionStatus.pending,
      },
      include: {
        ...suggestionInclude,
      },
    });
  }

  async changeStatus(
    input: Omit<ChangeStatusInput, 'userId'>,
  ): Promise<ChangeStatusResult> {
    const { suggestionId, roomId, status, expectedVersion } = input;

    try {
      const suggestion = await this.database.client.suggestion.update({
        where: {
          id: suggestionId,
          roomId,
          status: SuggestionStatus.pending,
          version: expectedVersion,
        },
        data: {
          status,
        },
        include: {
          ...suggestionInclude,
        },
      });

      return { type: 'success', suggestion };
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== 'P2025'
      ) {
        throw error;
      }

      const suggestion = await this.find(suggestionId, roomId);

      if (!suggestion) {
        return { type: 'not_found' };
      }

      if (suggestion.version !== expectedVersion) {
        return { type: 'version_conflict' };
      }

      return { type: 'already_reviewed' };
    }
  }
}
