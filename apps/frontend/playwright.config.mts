import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig, devices } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../..');
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5173';
const apiBaseURL = process.env.E2E_API_BASE_URL ?? 'http://localhost:3000/api/v1';

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results/e2e',
  timeout: 60_000,
  expect: {
    timeout: 10_000
  },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure'
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'corepack pnpm --parallel --filter backend --filter frontend dev',
        cwd: projectRoot,
        env: {
          ...process.env,
          VITE_API_BASE_URL: apiBaseURL
        },
        reuseExistingServer: true,
        timeout: 120_000,
        url: baseURL
      },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ]
});
