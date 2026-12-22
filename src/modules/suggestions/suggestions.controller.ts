import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '@shared/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@shared/decorators/current-user.decorator';

import {
  CreateOrReplaceSuggestionDto,
  ReviewSuggestionDto,
  SuggestionResponseDto,
} from './dto';
import { SuggestionsService } from './suggestions.service';

@UseGuards(JwtAuthGuard)
@Controller('rooms/:roomId/suggestions')
export class SuggestionsController {
  constructor(
    private readonly suggestionsService: SuggestionsService,
  ) {}

  @Get()
  @ApiResponse({
    status: 200,
    type: SuggestionResponseDto,
    isArray: true,
  })
  findAllByRoomId(
    @CurrentUser('id') userId: string,
    @Param('roomId') roomId: string,
  ) {
    return this.suggestionsService.findAllByRoomId(userId, roomId);
  }

  @Get(':suggestionId')
  @ApiResponse({
    status: 200,
    type: SuggestionResponseDto,
  })
  getSuggestion(
    @CurrentUser('id') userId: string,
    @Param('roomId') roomId: string,
    @Param('suggestionId') suggestionId: string,
  ) {
    return this.suggestionsService.getSuggestion(
      userId,
      roomId,
      suggestionId,
    );
  }

  @Post()
  @ApiResponse({
    status: 201,
    type: SuggestionResponseDto,
  })
  createOrReplaceSuggestion(
    @CurrentUser('id') userId: string,
    @Param('roomId') roomId: string,
    @Body() dto: CreateOrReplaceSuggestionDto,
  ) {
    return this.suggestionsService.createSuggestion(
      userId,
      roomId,
      dto,
    );
  }

  @Post(':suggestionId/approve')
  @ApiResponse({
    status: 201,
    type: SuggestionResponseDto,
  })
  approveSuggestion(
    @CurrentUser('id') userId: string,
    @Param('roomId') roomId: string,
    @Param('suggestionId') suggestionId: string,
    @Body() dto: ReviewSuggestionDto,
  ) {
    return this.suggestionsService.approveSuggestion({
      userId,
      roomId,
      suggestionId,
      expectedVersion: dto.expectedVersion,
    });
  }

  @Post(':suggestionId/reject')
  @ApiResponse({
    status: 201,
    type: SuggestionResponseDto,
  })
  rejectSuggestion(
    @CurrentUser('id') userId: string,
    @Param('roomId') roomId: string,
    @Param('suggestionId') suggestionId: string,
    @Body() dto: ReviewSuggestionDto,
  ) {
    return this.suggestionsService.rejectSuggestion({
      userId,
      roomId,
      suggestionId,
      expectedVersion: dto.expectedVersion,
    });
  }
}