import type { Document, onStatelessPayload } from '@hocuspocus/server';
import { Injectable, Logger } from '@nestjs/common';
import type { RoomRole } from 'src/generated/prisma/enums';
import type { ConnectionContext } from './hocuspocus.types';

@Injectable()
export class HocuspocusPermissionsService {
  private readonly logger = new Logger(HocuspocusPermissionsService.name);

  handleStateless(data: onStatelessPayload): Promise<void> {
    try {
      const payload = JSON.parse(data.payload) as {
        type?: string;
      };

      if (payload.type !== 'GET_PERMISSIONS') return Promise.resolve();

      const context = data.connection?.context as ConnectionContext | undefined;

      data.connection.sendStateless(
        JSON.stringify({
          type: 'PERMISSIONS',
          isReadOnly: Boolean(context?.isReadOnly),
          role: context?.role,
        }),
      );
    } catch (error) {
      this.logger.warn(
        `Failed to handle stateless message: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }

    return Promise.resolve();
  }

  updateUserPermissions(
    document: Document,
    userId: string,
    role: RoomRole,
  ): void {
    const isReadOnly = role === 'suggestor';

    for (const connection of document.getConnections()) {
      const context = connection.context as ConnectionContext | undefined;

      if (context?.user?.id !== userId) continue;

      connection.readOnly = isReadOnly;

      context.role = role;
      context.isReadOnly = isReadOnly;
      context.isOwner = role === 'owner';

      connection.sendStateless(
        JSON.stringify({
          type: 'PERMISSIONS',
          isReadOnly,
          role,
        }),
      );
    }
  }
}
