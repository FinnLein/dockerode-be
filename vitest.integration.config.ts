import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    tsconfigPaths({
      projects: [
        './tsconfig.json',
        './test/tsconfig.json'
      ]
    })
  ],
  test: {
    environment: 'node',
    include: ['test/integration/**/*.spec.ts'],
    hookTimeout: 120_000,
    testTimeout: 30_000,
    fileParallelism: false,
  },
});