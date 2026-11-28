import { Module } from '@nestjs/common';
import { RoomsMembersController } from './rooms-members/rooms-members.controller';
import { RoomsMembersRepository } from './rooms-members/rooms-members.repository';
import { RoomsMembersService } from './rooms-members/rooms-members.service';
import { RoomsController } from './rooms.controller';
import { RoomsRepository } from './rooms.repository';
import { RoomsService } from './rooms.service';

@Module({
  controllers: [RoomsController, RoomsMembersController],
  providers: [
    RoomsService,
    RoomsRepository,
    RoomsMembersService,
    RoomsMembersRepository,
  ],
  exports: [
    RoomsService,
    RoomsRepository,
    RoomsMembersService,
    RoomsMembersRepository,
  ],
})
export class RoomsModule {}
