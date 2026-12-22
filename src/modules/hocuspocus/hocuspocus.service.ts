import { Hocuspocus } from '@hocuspocus/server';
import { Injectable } from '@nestjs/common';
import { RoomRole } from 'src/generated/prisma/enums';
import type { SuggestionEvent } from '../suggestions/events';
import { HocuspocusAuthService } from './auth/hocuspocus-auth.service';
import { HocuspocusPermissionsService } from './hocuspocus-permissions.service';
import { HocuspocusPersistenceService } from './persistence/hocuspocus-persistence.service';

@Injectable()
export class HocuspocusService {
  private readonly hocuspocus: Hocuspocus;

  constructor(
    private readonly authService: HocuspocusAuthService,
    private readonly persistenceService: HocuspocusPersistenceService,
    private readonly permissionsService: HocuspocusPermissionsService,
  ) {
    this.hocuspocus = new Hocuspocus({
      debounce: 500,
      quiet: true,

      extensions: [
        this.persistenceService.createExtension(),
      ],

      onAuthenticate: (data) =>
        this.authService.authenticate(data),

      onStateless: (data) =>
        this.permissionsService.handleStateless(data),
    });
  }

  get instance(): Hocuspocus {
    return this.hocuspocus;
  }

  getDocument(roomId: string) {
    return this.hocuspocus.documents.get(roomId);
  }

  updateUserPermissions(
    roomId: string,
    userId: string,
    role: RoomRole,
  ): void {
    const document = this.getDocument(roomId);

    if (!document) return;

    this.permissionsService.updateUserPermissions(
      document,
      userId,
      role,
    );
  }

  broadcastSuggestionEvent(event: SuggestionEvent): void {
    const document = this.getDocument(event.payload.roomId);

    if (!document) return;

    const message = JSON.stringify(event);

    for (const connection of document.getConnections()) {
      connection.sendStateless(message);
    }
  }
}