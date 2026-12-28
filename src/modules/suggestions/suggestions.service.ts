import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OutboxService } from 'src/config/outbox';
import { Transactional, TransactionManager } from 'src/config/prisma';
import { RoomRole, SuggestionStatus } from 'src/generated/prisma/enums';
import { RoomsMembersService } from '../rooms/rooms-members';
import { CreateOrReplaceSuggestionDto } from './dto';
import {
  SuggestionEventPublisher,
  SuggestionRejectedEvent,
  type SuggestionUpsertedEvent,
} from './events';
import { SuggestionsMapper } from './suggestions.mapper';
import { SuggestionsRepository } from './suggestions.repository';
import type { ChangeStatusInput } from './types';

@Injectable()
export class SuggestionsService {
  constructor(
    private readonly suggestionsRepository: SuggestionsRepository,
    private readonly suggestionEventPublisher: SuggestionEventPublisher,
    private readonly suggestionsMapper: SuggestionsMapper,
    private readonly roomsMembersService: RoomsMembersService,
    private readonly transactionManager: TransactionManager,
    private readonly outboxService: OutboxService,
  ) {}

  async findAllByRoomId(userId: string, roomId: string) {
    await this.assertMember(userId, roomId);

    const suggestions =
      await this.suggestionsRepository.findAllByRoomId(roomId);

    return this.suggestionsMapper.toSuggestionResponseList(suggestions);
  }

  async getSuggestion(userId: string, roomId: string, suggestionId: string) {
    await this.assertMember(userId, roomId);

    const suggestion = await this.suggestionsRepository.find(
      suggestionId,
      roomId,
    );

    if (!suggestion) {
      throw new NotFoundException('Предложение не найдено.');
    }

    return this.suggestionsMapper.toSuggestionResponse(suggestion);
  }

  @Transactional()
  async createSuggestion(
    userId: string,
    roomId: string,
    dto: CreateOrReplaceSuggestionDto,
  ) {
    if (dto.baseCode === dto.suggestedCode) {
      throw new BadRequestException('Предложение должно иметь различия.');
    }

    const member = await this.assertMemberForUpdate(userId, roomId);

    if (member.role !== RoomRole.suggestor) {
      throw new ForbiddenException(
        'Только пользователь с ролью Suggestor может отправлять предложения.',
      );
    }

    const suggestion = await this.suggestionsRepository.createOrReplace({
      ...dto,
      authorId: member.id,
      roomId,
    });

    const upsertedEvent: SuggestionUpsertedEvent = {
      type: 'room.suggestion.upserted',
      payload: {
        suggestionId: suggestion.id,
        roomId,
        authorId: member.id,
        userId,
        language: suggestion.language,
        version: suggestion.version,
        status: SuggestionStatus.pending,
      },
    };

    this.transactionManager.afterCommit(() =>
      this.suggestionEventPublisher.publish(upsertedEvent),
    );

    return this.suggestionsMapper.toSuggestionResponse(suggestion);
  }

  approveSuggestion(input: Omit<ChangeStatusInput, 'status'>) {
    return this.changeStatus({ ...input, status: SuggestionStatus.approved });
  }

  @Transactional()
  async rejectSuggestion(input: Omit<ChangeStatusInput, 'status'>) {
    const suggestion = await this.changeStatus({
      ...input,
      status: SuggestionStatus.rejected,
    });

    const type = 'room.suggestion.rejected';

    const rejectedEvent: SuggestionRejectedEvent = {
      type,
      payload: {
        suggestionId: suggestion.id,
        roomId: input.roomId,
        status: 'rejected',
        authorId: suggestion.authorId,
        userId: suggestion.userId,
        version: suggestion.version,
      },
    };

    await this.outboxService.append({
      aggregateId: suggestion.id,
      aggregateType: 'suggestion',
      payload: rejectedEvent.payload,
      type,
    });

    return suggestion;
  }

  @Transactional()
  private async changeStatus(input: ChangeStatusInput) {
    const { userId, roomId, suggestionId, status, expectedVersion } = input;

    const member = await this.assertMemberForUpdate(userId, roomId);

    if (member.role !== RoomRole.owner) {
      throw new ForbiddenException(
        'Только владелец комнаты может рассматривать предложения.',
      );
    }

    const result = await this.suggestionsRepository.changeStatus({
      suggestionId,
      roomId,
      status,
      expectedVersion,
    });

    switch (result.type) {
      case 'not_found':
        throw new NotFoundException('Предложение не найдено.');

      case 'version_conflict':
        throw new ConflictException(
          'Предложение было изменено. Ознакомьтесь с его актуальной версией.',
        );

      case 'already_reviewed':
        throw new ConflictException('Предложение уже было рассмотрено.');

      case 'success':
        return this.suggestionsMapper.toSuggestionResponse(result.suggestion);
    }
  }

  private async assertMember(userId: string, roomId: string) {
    const member = await this.roomsMembersService.findMember(roomId, userId);

    if (!member) {
      throw new ForbiddenException('Вы не являетесь членом комнаты.');
    }

    return member;
  }

  private async assertMemberForUpdate(userId: string, roomId: string) {
    const member = await this.roomsMembersService.findMemberForUpdate(
      roomId,
      userId,
    );

    if (!member) {
      throw new ForbiddenException('Вы не являетесь членом комнаты.');
    }

    return member;
  }
}
