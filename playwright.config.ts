import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:3000',
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : {},
  },
  webServer: [
    {
      command: 'npm run start --workspace @clearcampus/api',
      url: 'http://127.0.0.1:4000/api/v1/health',
      reuseExistingServer: false,
      timeout: 30000,
      env: { NODE_ENV: 'development', LOG_LEVEL: 'silent', PORT: '4000', HOST: '127.0.0.1' },
    },
    {
      command: 'npm run start --workspace @clearcampus/web',
      url: 'http://127.0.0.1:3000',
      reuseExistingServer: false,
      timeout: 30000,
    },
  ],
});
