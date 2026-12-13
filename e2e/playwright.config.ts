import { defineConfig, devices, type ReporterDescription } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// Load ../.env (JS_USER, JS_PASS, ...) without extra dependencies
const envFile = path.resolve(__dirname, '../.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const i = line.indexOf('=');
    if (i > 0 && !line.startsWith('#')) process.env[line.slice(0, i)] ??= line.slice(i + 1);
  }
}

/**
 * Two ways to run the suite:
 *  - DAST mode  (ZAP_PROXY set, dast_scan.py does this): browser -> ZAP -> http://juice-shop:3000
 *  - Direct mode (ZAP_PROXY unset): browser -> http://localhost:3000, for writing/debugging tests,
 *    for the Playwright agents, and for sharded functional runs in CI.
 */
const zapProxy = process.env.ZAP_PROXY;
const isDast = Boolean(zapProxy);
const isCI = Boolean(process.env.CI);

// Sharded CI jobs write a *blob* report (raw, mergeable). Local runs get the HTML report directly.
// `npx playwright merge-reports --reporter html ./all-blob-reports` turns N blobs into one HTML report.
// Locally, `npm run shard:demo` simulates CI sharding.
const reporter: ReporterDescription[] = isCI
  ? [['blob'], ['github'], ['list']]
  : [['list'], ['html', { open: 'never' }]];

export default defineConfig({
  testDir: './tests',
  // DAST: one browser at a time keeps the recorded traffic clean.
  // Direct: let Playwright parallelise (tests are independent: unique users/data per test).
  fullyParallel: !isDast,
  workers: isDast ? 1 : process.env.WORKERS ?? (isCI ? 2 : undefined),
  retries: isCI && !isDast ? 1 : 0,
  forbidOnly: isCI,                               // a stray test.only fails CI instead of silently skipping the rest
  // The healer lab is broken on purpose: hidden unless asked for, either with `--grep @lab` on the CLI
  // or LAB=1 (which .mcp.json sets, so the healer agent's MCP server can see the lab tests).
  grepInvert: process.env.LAB || process.argv.includes('@lab') ? undefined : /@lab/,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter,
  use: {
    baseURL: process.env.BASE_URL ?? (isDast ? 'http://juice-shop:3000' : 'http://localhost:3000'),
    ...(isDast && { proxy: { server: zapProxy! } }),
    ignoreHTTPSErrors: true,                      // ZAP re-signs HTTPS with its own CA
    actionTimeout: 15_000,                        // a stale locator fails in 15s, not after the whole 60s test timeout
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    headless: isCI || process.env.HEADED !== '1',
    testIdAttribute: 'data-test-id',
    // Lets a machine with a pre-installed browser (e.g. a cloud sandbox) point at it; unset = Playwright's own.
    ...(process.env.PW_CHROMIUM_PATH && { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } }),
  },
  projects: [
    // Runs first: makes sure the scan user exists (Juice Shop keeps data in memory).
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
  ],
});
