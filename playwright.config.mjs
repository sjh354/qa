import { defineConfig } from 'playwright/test';

export default defineConfig({
  testDir: 'recordings',
  testMatch: '**/flow.spec.mjs',
  timeout: 10 * 60_000,
  workers: 1,
  outputDir: 'out/replay/results',
  reporter: [['list'], ['html', { outputFolder: 'out/replay/report', open: 'never' }]],
  use: {
    storageState: process.env.QA_AUTH,
    trace: 'on',
    screenshot: 'on',
    video: 'on',
  },
});
