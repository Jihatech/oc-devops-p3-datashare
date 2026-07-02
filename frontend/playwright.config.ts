import { defineConfig, devices } from '@playwright/test';

/**
 * Config Playwright : démarre automatiquement le back-end (sqljs, en mémoire)
 * et le front-end, puis exécute les 3 scénarios critiques.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    acceptDownloads: true,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npx ts-node -r tsconfig-paths/register src/main.ts',
      cwd: '../backend',
      url: 'http://localhost:3001/api/docs',
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
      env: {
        NODE_ENV: 'test',
        DB_DRIVER: 'sqljs',
        JWT_SECRET: 'e2e-secret',
        PORT: '3001',
        FRONTEND_ORIGIN: 'http://localhost:5173',
        UPLOAD_DIR: 'e2e-uploads',
      },
    },
    {
      command: 'npm run dev',
      cwd: '.',
      url: 'http://localhost:5173',
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
