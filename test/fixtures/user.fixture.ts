import type { PrismaService } from '@config/prisma';
import { randomUUID } from 'node:crypto';
import { UserRole } from 'src/generated/prisma/enums';

interface CreateUserFixtureInput {
  name?: string;
  email?: string | null;
  password?: string;
  role?: UserRole;
  avatarUrl?: string;
}

const createUserFixture = (
  prisma: PrismaService,
  input: CreateUserFixtureInput = {},
) => {
  return prisma.user.create({
    data: {
      name: 'Test User',
      email: `test-${randomUUID()}@example.com`,
      role: UserRole.user,
      ...input,
    },
  });
};

export { createUserFixture };
