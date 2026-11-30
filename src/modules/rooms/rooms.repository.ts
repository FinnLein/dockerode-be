import { PrismaService } from '@config/prisma';
import { Injectable } from '@nestjs/common';
import { Prisma } from 'src/generated/prisma/client';

@Injectable()
export class RoomsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(roomId: string, userId?: string) {
    return this.prisma.room.findUnique({
      where: { id: roomId },
      include: {
        members: {
          where: {
            userId,
          },
        },
      },
    });
  }

  create(data: Prisma.RoomCreateInput) {
    return this.prisma.room.create({
      data,
      select: {
        id: true,
        taskId: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  update(id: string, snapshot: Uint8Array) {
    return this.prisma.room.update({
      where: { id },
      data: {
        snapshot: Buffer.from(snapshot),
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

  saveSnapshot(id: string, snapshot: Uint8Array) {
    return this.prisma.room.updateMany({
      where: { id },
      data: {
        snapshot: Buffer.from(snapshot),
      },
    });
  }
}
