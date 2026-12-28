import type { PrismaService } from '@config/prisma';
import { createRoomMemberFixture } from './room-member.fixture';
import { createRoomFixture } from './room.fixture';
import { createSuggestionFixture } from './suggestion.fixture';
import { createTaskFixture } from './task.fixture';
import { createUserFixture } from './user.fixture';

const createPendingSuggestionFixture = async (prisma: PrismaService) => {
  const owner = await createUserFixture(prisma);
  const suggestor = await createUserFixture(prisma);
  const task = await createTaskFixture(prisma);

  const room = await createRoomFixture(prisma, {
    ownerId: owner.id,
    taskId: task.id,
  });

  const ownerMember = await createRoomMemberFixture(prisma, {
    roomId: room.id,
    userId: owner.id,
    role: 'owner',
  });

  const suggestorMember = await createRoomMemberFixture(prisma, {
    roomId: room.id,
    userId: suggestor.id,
    role: 'suggestor',
  });

  const suggestion = await createSuggestionFixture(prisma, {
    roomId: room.id,
    authorId: suggestorMember.id,
  });

  return {
    owner,
    suggestor,
    task,
    room,
    ownerMember,
    suggestorMember,
    suggestion: {
      ...suggestion,
      userId: suggestor.id,
    },
  };
};

export { createPendingSuggestionFixture };
