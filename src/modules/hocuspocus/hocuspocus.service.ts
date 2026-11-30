import { RabbitMQService } from '@config/rabbitmq/rabbitmq.service';
import { Database } from '@hocuspocus/extension-database';
import { Hocuspocus, type WebSocketLike } from '@hocuspocus/server';
import { RoomsRepository } from '@modules/rooms/rooms.repository';
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import * as cookie from 'cookie';
import type { Peer } from 'crossws';
import crossws from 'crossws/adapters/node';
import type { Server as HttpServer } from 'node:http';
import { RoomRole } from 'src/generated/prisma/enums';
import { TokensService } from './../auth/tokens/tokens.service';
import { ConnectionContext, HocuspocusConnection } from './hocuspocus.types';
import { isRoomPayload } from './utils/isRoomPayload';

@Injectable()
export class HocuspocusService implements OnModuleDestroy, OnModuleInit {
  private readonly logger = new Logger(HocuspocusService.name);
  private readonly hocuspocus: Hocuspocus;
  private readonly connections = new WeakMap<Peer, HocuspocusConnection>();

  constructor(
    private readonly roomsRepository: RoomsRepository,
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly tokensService: TokensService,
    private readonly rabbitMQService: RabbitMQService,
  ) {
    this.hocuspocus = new Hocuspocus({
      debounce: 500,
      quiet: true,
      extensions: [
        new Database({
          fetch: async ({ documentName }) => {
            const room = await this.roomsRepository.findById(documentName);
            return room?.snapshot ? new Uint8Array(room.snapshot) : null;
          },
          store: async ({ documentName, state }) => {
            await this.roomsRepository.saveSnapshot(documentName, state);
          },
        }),
      ],
      onAuthenticate: async (data): Promise<ConnectionContext> => {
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
      },

      onStateless: (data) => {
        try {
          const payload = JSON.parse(data.payload) as { type?: string };

          if (payload.type === 'GET_PERMISSIONS') {
            const context = data.connection?.context as
              | ConnectionContext
              | undefined;

            const messageData = {
              type: 'PERMISSIONS',
              isReadOnly: Boolean(context?.isReadOnly),
              role: context?.role,
            };

            data.connection.sendStateless(JSON.stringify(messageData));
          }
        } catch (error) {
          this.logger.warn(
            `Failed to handle stateless message: ${error instanceof Error ? error.message : 'Unknown error'}`,
          );
        }

        return Promise.resolve();
      },
    });
  }

  async onModuleInit() {
    const httpServer =
      this.httpAdapterHost.httpAdapter.getHttpServer() as HttpServer;

    const ws = crossws({
      hooks: {
        open: (peer) => {
          const connection = this.hocuspocus.handleConnection(
            peer.websocket as unknown as WebSocketLike,
            peer.request,
          );
          this.connections.set(peer, connection);
        },
        message: (peer, message) => {
          this.connections.get(peer)?.handleMessage(message.uint8Array());
        },
        close: (peer, event) => {
          this.connections.get(peer)?.handleClose({
            code: event.code ?? 1000,
            reason: event.reason ?? '',
          });
          this.connections.delete(peer);
        },
      },
    });

    httpServer.on('upgrade', (request, socket, head) => {
      if (request.url?.startsWith('/collab')) {
        ws.handleUpgrade(request, socket, head);
      }
    });

    this.logger.log('Hocuspocus attached to main HTTP server on /collab');

    await this.rabbitMQService.subscribeToExchange(
      'room.member.role.updated',
      (rawMsg) => {
        if (!isRoomPayload(rawMsg)) {
          return Promise.resolve();
        }

        const { userId, role, roomId } = rawMsg;

        this.updateUserPermissions(roomId, userId, role);

        return Promise.resolve();
      },
    );

    this.logger.log(
      'Hocuspocus подписался на exchange room.member.role.updated',
    );
  }

  onModuleDestroy() {
    this.hocuspocus.closeConnections();
  }

  updateUserPermissions(roomId: string, userId: string, role: RoomRole) {
    const document = this.hocuspocus.documents.get(roomId);

    if (!document) return;

    const isReadOnly = role === 'suggestor';

    for (const connection of document.getConnections()) {
      const context = connection.context as ConnectionContext | undefined;

      if (context?.user?.id !== userId) continue;

      connection.readOnly = isReadOnly;

      context.role = role;
      context.isReadOnly = isReadOnly;
      context.isOwner = role === 'owner';

      connection.sendStateless(
        JSON.stringify({
          type: 'PERMISSIONS',
          isReadOnly,
          role,
        }),
      );
    }
  }
}
