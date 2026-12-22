import { Prisma } from 'src/generated/prisma/client';

const findMemberForUpdateQuery = (roomId: string, userId: string) => Prisma.sql`
	SELECT "id", "role" 
	FROM "room_member"
	WHERE "roomId" = ${roomId} AND "userId" = ${userId}
	FOR UPDATE 
`

export { findMemberForUpdateQuery };

