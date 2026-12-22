import type { WebSocketLike } from '@hocuspocus/server';
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { Peer } from 'crossws';
import crossws from 'crossws/adapters/node';
import type { Server as HttpServer } from 'node:http';
import { HocuspocusService } from '../hocuspocus.service';
import { HocuspocusConnection } from '../hocuspocus.types';

@Injectable()
export class HocuspocusTransportService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(
    HocuspocusTransportService.name,
  );

  private readonly connections = new WeakMap<
    Peer,
    HocuspocusConnection
  >();

  private detachUpgradeListener?: () => void;

  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly hocuspocusService: HocuspocusService,
  ) {}

  onModuleInit(): void {
    const httpServer =
      this.httpAdapterHost.httpAdapter.getHttpServer() as HttpServer;

    const hocuspocus = this.hocuspocusService.instance;

    const ws = crossws({
      hooks: {
        open: (peer) => {
          const connection = hocuspocus.handleConnection(
            peer.websocket as unknown as WebSocketLike,
            peer.request,
          );

          this.connections.set(peer, connection);
        },

        message: (peer, message) => {
          this.connections
            .get(peer)
            ?.handleMessage(message.uint8Array());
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

    const handleUpgrade: Parameters<
      HttpServer['on']
    >[1] = (request, socket, head) => {
      if (request.url?.startsWith('/collab')) {
        ws.handleUpgrade(request, socket, head);
      }
    };

    httpServer.on('upgrade', handleUpgrade);

    this.detachUpgradeListener = () => {
      httpServer.off('upgrade', handleUpgrade);
    };

    this.logger.log(
      'Hocuspocus attached to main HTTP server on /collab',
    );
  }

  onModuleDestroy(): void {
    this.detachUpgradeListener?.();
    this.hocuspocusService.instance.closeConnections();
  }
}