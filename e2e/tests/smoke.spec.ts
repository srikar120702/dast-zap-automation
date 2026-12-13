import { test, expect } from '@playwright/test';

// Pre-setup check for DAST mode: the browser reaches Juice Shop *through ZAP*
// (http://juice-shop:3000 only resolves via the proxy). Meaningless without ZAP, so skip it then.
// File-level skip: evaluated before fixtures, so no browser is even launched.
test.skip(!process.env.ZAP_PROXY, 'only runs in DAST mode (ZAP_PROXY set)');

test('juice shop loads through ZAP proxy', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/OWASP Juice Shop/);
});
