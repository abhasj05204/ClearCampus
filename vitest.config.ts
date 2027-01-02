import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include: [
      'tests/unit/**/*.test.ts',
      'tests/integration/**/*.test.ts',
      'tests/database/**/*.test.mjs',
      'tests/catalog/**/*.test.mjs',
    ],
    environment: 'node',
    testTimeout: 10000,
  },
});
