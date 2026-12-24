import { defineConfig } from '@playwright/test'

// Runs against the production build and the real server. Uses the installed Chrome, so nothing extra is downloaded.
// The graphics card draws the page, as it does for a shopper. Without it the glass is drawn by the processor and every test crawls.
const chrome = { channel: 'chrome', launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-angle=d3d11', '--enable-gpu', '--mute-audio'] } }
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  expect: { timeout: 12_000 },
  // Tests do not share anything, so they can run side by side. Three is what an 8 GB laptop handles comfortably.
  fullyParallel: true,
  workers: 3,
  reporter: [['list']],
  outputDir: '.cache/test-results',
  use: { baseURL: 'http://127.0.0.1:4173', timezoneId: 'Asia/Karachi', locale: 'en-GB', trace: 'off', screenshot: 'only-on-failure' },
  // `ALL_BROWSERS=1` adds Firefox and Safari's engine. Install them once with: npx playwright install firefox webkit
  projects: [
    ...(process.env.ALL_BROWSERS
      ? (['firefox', 'webkit'] as const).map((browserName) => ({ name: browserName, use: { browserName, viewport: { width: 1366, height: 768 } }, testMatch: /(journey|start)\.spec\.ts/ }))
      : []),
    { name: 'laptop', use: { ...chrome, viewport: { width: 1366, height: 768 } } },
    { name: 'phone', use: { ...chrome, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, testMatch: /(journey|screens)\.spec\.ts/ },
  ],
  webServer: { command: 'node server/index.ts', url: 'http://127.0.0.1:4173', reuseExistingServer: true, timeout: 20_000 },
})
