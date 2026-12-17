import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';
const executablePath = process.env.CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL,
    browserName: 'chromium',
    timezoneId: 'Europe/Istanbul',
    launchOptions: executablePath ? { executablePath } : {},
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'python3 -m http.server 4173 --bind 127.0.0.1',
    url: baseURL + '/kemt/',
    reuseExistingServer: false,
  },
});
