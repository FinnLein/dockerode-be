import type { Hocuspocus } from '@hocuspocus/server';
import type { RoomRole } from 'src/generated/prisma/enums';

type HocuspocusConnection = ReturnType<Hocuspocus['handleConnection']>;

interface ConnectionContext {
  user?: {
    id: string;
  };
  role?: RoomRole;
  isReadOnly?: boolean;
  isOwner?: boolean;
}

interface RoomPayload {
  roomId: string;
  userId: string;
  role: RoomRole;
}

export type { ConnectionContext, HocuspocusConnection, RoomPayload };
