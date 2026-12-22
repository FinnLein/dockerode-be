import { Database } from '@hocuspocus/extension-database';
import { RoomsRepository } from '@modules/rooms/rooms.repository';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HocuspocusPersistenceService {
  constructor(
    private readonly roomsRepository: RoomsRepository,
  ) {}

  async fetchSnapshot(
    roomId: string,
  ): Promise<Uint8Array | null> {
    const room = await this.roomsRepository.findById(roomId);

    return room?.snapshot
      ? new Uint8Array(room.snapshot)
      : null;
  }

  async storeSnapshot(
    roomId: string,
    state: Uint8Array,
  ): Promise<void> {
    await this.roomsRepository.saveSnapshot(roomId, state);
  }

  createExtension(): Database {
    return new Database({
      fetch: ({ documentName }) =>
        this.fetchSnapshot(documentName),

      store: ({ documentName, state }) =>
        this.storeSnapshot(documentName, state),
    });
  }
}