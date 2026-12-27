import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5173';
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.e2e.js',
  workers: 1,
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: [
    {
      command: 'python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000',
      url: 'http://127.0.0.1:8000/api/health',
      reuseExistingServer: true,
    },
    { command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort', url: baseURL, reuseExistingServer: true },
  ],
});
