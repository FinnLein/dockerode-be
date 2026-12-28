import type { PrismaService } from '@config/prisma';
import { RoomRole } from 'src/generated/prisma/enums';

interface CreateRoomMemberFixtureInput {
  roomId: string;
  userId: string;
  role?: RoomRole;
}

const createRoomMemberFixture = (
  prisma: PrismaService,
  input: CreateRoomMemberFixtureInput,
) => {
  return prisma.roomMember.create({
    data: {
      roomId: input.roomId,
      userId: input.userId,
      role: input.role ?? RoomRole.suggestor,
    },
  });
};

export { createRoomMemberFixture };
