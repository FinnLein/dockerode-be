import { PrismaService } from '@config/prisma';
import { ConfigService } from '@nestjs/config';
import { TestPostgresContainer } from './postgres-container';
import { applyMigrations } from './prisma-migrations';

export class TestDatabase {
  private readonly container = new TestPostgresContainer();
  private prisma: PrismaService | undefined;

  async start() {
    try {
      await this.container.start();

      const connectionString = this.container.getConnectionString();

      applyMigrations(connectionString);

      const config = new ConfigService({
        DATABASE_URL: connectionString,
      });
      this.prisma = new PrismaService(config);

      await this.prisma.onModuleInit();
    } catch (error) {
      try {
        await this.stop();
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          'Ошибка инициализации и очистки тестовой БД',
        );
      }

      throw error;
    }
  }

  getPrisma(): PrismaService {
    if (!this.prisma) {
      throw new Error('Тестовая база данных не инициализирована.');
    }

    return this.prisma;
  }

  async stop() {
    try {
      await this.prisma?.onModuleDestroy();
      this.prisma = undefined;
    } finally {
      await this.container.stop();
    }
  }

  async clean() {
    const prisma = this.getPrisma();

    await prisma.$executeRaw`
			TRUNCATE TABLE "user","task","outbox_message" CASCADE;
		`;
  }
}
