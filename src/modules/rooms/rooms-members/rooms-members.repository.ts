import { DatabaseClient } from '@config/prisma';
import { Injectable } from '@nestjs/common';
import { RoomRole } from 'src/generated/prisma/enums';
import { findMemberForUpdateQuery } from './queries/findMemberForUpdate';

@Injectable()
export class RoomsMembersRepository {
  constructor(private readonly database: DatabaseClient) {}

  async findMember(roomId: string, userId: string) {
    return this.database.client.roomMember.findUnique({
      where: {
        roomId_userId: {
          roomId,
          userId,
        },
      },
      select: {
        id: true,
        role: true,
      },
    });
  }

  async findMemberForUpdate(roomId: string, userId: string) {
    const result = await this.database.transactionClient.$queryRaw<
      { id: string; role: RoomRole }[]
    >(findMemberForUpdateQuery(roomId, userId));

    return result[0] ?? null;
  }

  updateMemberRole(roomId: string, userId: string, role: RoomRole) {
    return this.database.client.roomMember.update({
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
    return this.database.client.roomMember.upsert({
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
