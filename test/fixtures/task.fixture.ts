import type { PrismaService } from '@config/prisma';
import { randomUUID } from 'node:crypto';
import type { Prisma } from 'src/generated/prisma/client';
import { Language } from 'src/generated/prisma/enums';

interface CreateTaskFixtureInput {
  title?: string;
  description?: Prisma.InputJsonValue;
  language?: Language[];
  testCases?: Prisma.InputJsonValue;
  initialCode?: {
    language: Language;
    template: string;
  }[];
}

const createTaskFixture = (
  prisma: PrismaService,
  input: CreateTaskFixtureInput = {},
) => {
  const { initialCode = [], ...data } = input;

  return prisma.task.create({
    data: {
      title: `Test Task ${randomUUID()}`,
      description: {},
      language: [Language.javascript],
      testCases: [],
      ...data,
      initialCode: {
        create: initialCode,
      },
    },
  });
};

export { createTaskFixture };
