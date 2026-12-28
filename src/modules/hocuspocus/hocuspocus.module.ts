import { RoomsModule } from '@modules/rooms/rooms.module';
import { Global, Module } from '@nestjs/common';
import { TokensModule } from './../auth/tokens/tokens.module';
import { HocuspocusAuthService } from './auth';
import { RoomRoleEventSubscriber, SuggestionEventSubscriber } from './events';
import { HocuspocusDocumentsService } from './hocuspocus-documents.service';
import { HocuspocusPermissionsService } from './hocuspocus-permissions.service';
import { HocuspocusService } from './hocuspocus.service';
import { HocuspocusPersistenceService } from './persistence';
import { HocuspocusTransportService } from './transport';

@Global()
@Module({
  imports: [RoomsModule, TokensModule],
  providers: [
    HocuspocusService,
    HocuspocusAuthService,
    HocuspocusPersistenceService,
    HocuspocusPermissionsService,
    HocuspocusTransportService,
    HocuspocusDocumentsService,
    RoomRoleEventSubscriber,
    SuggestionEventSubscriber,
  ],
  exports: [HocuspocusService, HocuspocusDocumentsService],
})
export class HocuspocusModule {}
