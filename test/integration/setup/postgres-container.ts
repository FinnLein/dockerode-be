import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { PostgreSqlContainer } from '@testcontainers/postgresql';

export class TestPostgresContainer {
  private container: StartedPostgreSqlContainer | undefined;

  async start() {
    this.container = await new PostgreSqlContainer('postgres:18.6-alpine')
      .withDatabase('dockerode_test')
      .withUsername('test_user')
      .withPassword('test_password')
      .start();
  }

  async stop() {
    await this.container?.stop();
    this.container = undefined;
  }

  getConnectionString(): string {
    if (!this.container) {
      throw new Error('Тестовый PostgreSQL не запущен');
    }

    return this.container.getConnectionUri();
  }
}
