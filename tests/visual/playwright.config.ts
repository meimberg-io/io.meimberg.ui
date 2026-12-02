import {defineConfig, devices} from '@playwright/test'

const PORT = 6008

// Runs inside the Playwright container (`make visual`), so every machine measures
// with the same browser build and the same system fonts.
export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  outputDir: './results',
  fullyParallel: true,
  // More browsers than this overload the container on a laptop that also runs Storybook and an app: pages stop loading.
  workers: 4,
  forbidOnly: true,
  // One retry absorbs a crashed browser target; a test that needs it is listed as flaky in the report.
  retries: 1,
  reporter: [['list'], ['html', {outputFolder: './report', open: 'never'}]],
  expect: {
    // A loaded machine needs longer than the default five seconds for a story to settle.
    timeout: 15_000,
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
