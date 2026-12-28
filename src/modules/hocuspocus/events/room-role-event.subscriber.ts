import { RabbitMQService } from '@config/rabbitmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { HocuspocusService } from '../hocuspocus.service';
import { isRoomPayload } from '../utils/isRoomPayload';

@Injectable()
export class RoomRoleEventSubscriber implements OnModuleInit {
  private readonly logger = new Logger(RoomRoleEventSubscriber.name);

  constructor(
    private readonly rabbitMQService: RabbitMQService,
    private readonly hocuspocusService: HocuspocusService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.rabbitMQService.subscribeToExchange({
      exchangeName: 'room.member.role.updated',
      exchangeType: 'fanout',
      handler: (rawMsg) => this.handleMessage(rawMsg),
      durable: false,
    });

    this.logger.log(
      'Hocuspocus подписался на exchange room.member.role.updated',
    );
  }

  private async handleMessage(rawMsg: unknown): Promise<void> {
    if (!isRoomPayload(rawMsg)) return;

    const { userId, role, roomId } = rawMsg;

    this.hocuspocusService.updateUserPermissions(roomId, userId, role);

    return Promise.resolve();
  }
}
