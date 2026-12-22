import { RabbitMQService } from '@config/rabbitmq';
import {
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { HocuspocusService } from '../hocuspocus.service';
import { isRoomPayload } from '../utils/isRoomPayload';

@Injectable()
export class RoomRoleEventSubscriber implements OnModuleInit {
  private readonly logger = new Logger(
    RoomRoleEventSubscriber.name,
  );

  constructor(
    private readonly rabbitMQService: RabbitMQService,
    private readonly hocuspocusService: HocuspocusService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.rabbitMQService.subscribeToExchange(
      'room.member.role.updated',
      (rawMsg) => this.handleMessage(rawMsg),
    );

    this.logger.log(
      'Hocuspocus подписался на exchange room.member.role.updated',
    );
  }

  private async handleMessage(rawMsg: unknown): Promise<void> {
    if (!isRoomPayload(rawMsg)) return;

    const { userId, role, roomId } = rawMsg;

    this.hocuspocusService.updateUserPermissions(
      roomId,
      userId,
      role,
    );
  }
}