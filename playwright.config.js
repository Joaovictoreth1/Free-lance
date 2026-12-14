import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  workers: process.env.CI ? 2 : 3,
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: 'http://127.0.0.1:4181/Free-lance/',
    browserName: 'chromium',
    launchOptions: {
      args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node tests/serve.js',
    url: 'http://127.0.0.1:4181/Free-lance/',
    reuseExistingServer: !process.env.CI,
  },
});
