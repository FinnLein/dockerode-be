import { execSync } from 'child_process';

const applyMigrations = (connectionString: string) => {
  execSync('pnpm exec prisma migrate deploy', {
    env: {
      ...process.env,
      DATABASE_URL: connectionString,
    },
    stdio: 'inherit',
  });
};

export { applyMigrations };
