import { defineConfig, devices } from '@playwright/test';

const port = 4173;
const externalBaseUrl = process.env['E2E_BASE_URL'];

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: externalBaseUrl ?? `http://localhost:${port}`,
    trace: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: { args: ['--use-gl=angle', '--enable-gpu'] },
      },
    },
  ],
  ...(externalBaseUrl === undefined
    ? {
        webServer: {
          command: `npm run preview -- --port ${String(port)} --strictPort`,
          port,
          reuseExistingServer: !process.env['CI'],
        },
      }
    : {}),
});
