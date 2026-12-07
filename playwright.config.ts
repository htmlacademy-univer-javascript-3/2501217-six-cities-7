import { defineConfig, devices } from '@playwright/test';

const WEB_SERVER = {
  host: '127.0.0.1',
  port: 4173,
} as const;
const BASE_URL = `http://${WEB_SERVER.host}:${WEB_SERVER.port}`;

export default defineConfig({
  testDir: './src',
  testMatch: '**/*.e2e.ts',
  workers: 2,
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: `npm run preview -- --host ${WEB_SERVER.host} --port ${WEB_SERVER.port} --strictPort`,
    url: BASE_URL,
  },
});
