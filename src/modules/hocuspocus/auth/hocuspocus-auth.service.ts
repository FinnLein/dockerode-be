import { RoomsRepository } from '@modules/rooms/rooms.repository';
import { Injectable } from '@nestjs/common';
import type { onAuthenticatePayload } from '@hocuspocus/server';
import * as cookie from 'cookie';
import { RoomRole } from 'src/generated/prisma/enums';
import { TokensService } from '../../auth/tokens/tokens.service';
import { ConnectionContext } from '../hocuspocus.types';

@Injectable()
export class HocuspocusAuthService {
  constructor(
    private readonly roomsRepository: RoomsRepository,
    private readonly tokensService: TokensService,
  ) {}

  async authenticate(
    data: onAuthenticatePayload,
  ): Promise<ConnectionContext> {
    const cookieString = data.requestHeaders.get('cookie');
    const cookies = cookie.parseCookie(cookieString ?? '');
    const accessToken = cookies.accessToken;

    if (!accessToken) {
      throw new Error('TOKEN_MISSING');
    }

    const payload = await this.tokensService.verify(accessToken);

    if (!payload) {
      throw new Error('INVALID_TOKEN');
    }

    const room = await this.roomsRepository.findById(
      data.documentName,
      payload.id,
    );

    if (!room) {
      throw new Error('ROOM_NOT_FOUND');
    }

    let role: RoomRole = 'suggestor';
    const existingMember = room.members?.[0];

    if (room.ownerId === payload.id) {
      role = 'owner';
    } else if (existingMember) {
      role = existingMember.role;
    } else {
      const createdMember = await this.roomsRepository.upsertMember(
        room.id,
        payload.id,
      );

      role = createdMember.role;
    }

    const isOwner = role === 'owner';
    const isReadOnly = role === 'suggestor';

    if (isReadOnly) {
      data.connectionConfig.readOnly = true;
    }

    return {
      user: payload,
      role,
      isReadOnly,
      isOwner,
    };
  }
}