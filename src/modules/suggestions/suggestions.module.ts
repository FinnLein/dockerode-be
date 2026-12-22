import { RoomsModule } from '@modules/rooms/rooms.module';
import { Module } from '@nestjs/common';
import { OutboxModule } from 'src/config/outbox';
import { SuggestionEventPublisher } from './events';
import { SuggestionsController } from './suggestions.controller';
import { SuggestionsMapper } from './suggestions.mapper';
import { SuggestionsRepository } from './suggestions.repository';
import { SuggestionsService } from './suggestions.service';

@Module({
  imports: [RoomsModule, OutboxModule],
  controllers: [SuggestionsController],
  providers: [
    SuggestionsService, 
    SuggestionsRepository, 
    SuggestionEventPublisher,
    SuggestionsMapper
  ],
  exports: [SuggestionsService, SuggestionsRepository],
})
export class SuggestionsModule { }
