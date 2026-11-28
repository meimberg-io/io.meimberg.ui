import {defineConfig, devices} from '@playwright/test'

const PORT = 6008

// Runs inside the Playwright container (`make visual`) so local and CI
// renders come from the same browser build and the same system fonts.
export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  outputDir: './results',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [['list'], ['html', {outputFolder: './report', open: 'never'}]],
  expect: {
    toHaveScreenshot: {animations: 'disabled', caret: 'hide', maxDiffPixels: 0, threshold: 0},
  },
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: {width: 1280, height: 800},
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'Europe/Berlin',
    reducedMotion: 'reduce',
  },
  webServer: {
    command: `node tests/visual/serve.mjs storybook-static ${PORT}`,
    cwd: '../..',
    port: PORT,
    reuseExistingServer: false,
  },
})
