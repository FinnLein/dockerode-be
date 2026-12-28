import { RoomRole } from 'src/generated/prisma/enums';
import type { RoomPayload } from '../hocuspocus.types';

const isRoomPayload = (data: unknown): data is RoomPayload => {
  if (typeof data !== 'object' || data === null) {
    return false;
  }

  const candidate = data as Record<string, unknown>;

  return (
    typeof candidate.roomId === 'string' &&
    candidate.roomId.trim().length > 0 &&
    typeof candidate.userId === 'string' &&
    candidate.userId.trim().length > 0 &&
    Object.values(RoomRole).includes(candidate.role as RoomRole)
  );
};

export { isRoomPayload };
