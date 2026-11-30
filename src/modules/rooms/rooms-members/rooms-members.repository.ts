import { PrismaService } from '@config/prisma';
import { Injectable } from '@nestjs/common';
import { RoomRole } from 'src/generated/prisma/enums';

@Injectable()
export class RoomsMembersRepository {
  constructor(private readonly prisma: PrismaService) {}

  updateMemberRole(roomId: string, userId: string, role: RoomRole) {
    return this.prisma.roomMember.update({
      where: {
        roomId_userId: {
          roomId,
          userId,
        },
      },
      data: {
        role,
      },
    });
  }

  upsertMember(roomId: string, userId: string) {
    return this.prisma.roomMember.upsert({
      where: {
        roomId_userId: {
          roomId,
          userId,
        },
      },
      update: {},
      create: {
        roomId,
        userId,
        role: 'suggestor',
      },
    });
  }
}
