import { RabbitMQService } from '@config/rabbitmq';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RoomsRepository } from '../rooms.repository';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { RoomsMembersRepository } from './rooms-members.repository';

@Injectable()
export class RoomsMembersService {
  constructor(
    private readonly roomsMembersRepository: RoomsMembersRepository,
    private readonly roomsRepository: RoomsRepository,
    private readonly rabbitMQService: RabbitMQService,
  ) { }

  async findMember(roomId: string, userId: string) {
    return this.roomsMembersRepository.findMember(roomId, userId)
  }

  findMemberForUpdate(
    roomId: string,
    userId: string
  ) {
    return this.roomsMembersRepository.findMemberForUpdate(roomId, userId)
  }

  async updateMemberRole(
    ownerId: string,
    userId: string,
    dto: UpdateMemberRoleDto,
  ) {
    const { roomId, role } = dto;

    const room = await this.roomsRepository.findById(roomId);

    if (!room) {
      throw new NotFoundException('Комната не найдена');
    }

    if (ownerId !== room?.ownerId) {
      throw new BadRequestException(
        'Только владелец может менять роль участников',
      );
    }

    if (ownerId === userId) {
      throw new BadRequestException('Нельзя изменить роль самому себе');
    }

    const updatedMember = await this.roomsMembersRepository.updateMemberRole(
      roomId,
      userId,
      role,
    );

    await this.rabbitMQService.broadcast('room.member.role.updated', {
      roomId,
      userId,
      role,
    });

    return updatedMember;
  }
}
