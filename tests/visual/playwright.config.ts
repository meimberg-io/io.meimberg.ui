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
  // One retry absorbs a crashed browser target; a test that needs it is listed as flaky in the report.
  retries: 1,
  reporter: [['list'], ['html', {outputFolder: './report', open: 'never'}]],
  expect: {
    // A loaded machine needs longer than the default five seconds for two identical frames.
    timeout: 15_000,
    // `threshold: 0` compares colours exactly. `maxDiffPixels` tolerates the
    // few pixels of antialiasing on rounded edges that differ between the
    // development machine and the CI runner (up to 13 measured); a colour or
    // layout change moves far more than that.
    toHaveScreenshot: {animations: 'disabled', caret: 'hide', maxDiffPixels: 16, threshold: 0},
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
