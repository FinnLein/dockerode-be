import type { PrismaService } from '@config/prisma';

interface CreateRoomFixtureInput {
  ownerId: string;
  taskId: string;
}

const createRoomFixture = (
  prisma: PrismaService,
  input: CreateRoomFixtureInput,
) => {
  return prisma.room.create({
    data: {
      ownerId: input.ownerId,
      taskId: input.taskId,
    },
  });
};

export { createRoomFixture };
