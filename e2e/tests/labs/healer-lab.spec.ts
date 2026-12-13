import { test, expect } from '@fixtures';

/**
 * HEALER LAB: these tests are broken ON PURPOSE (each in a different way).
 * They are tagged @lab and excluded from normal runs (see grepInvert in playwright.config.ts).
 * Run them with:  npm run test:lab   (= npx playwright test --grep @lab)
 * Then ask Claude Code (started in e2e/):  "use the playwright-test-healer agent to fix tests/labs/healer-lab.spec.ts"
 * Reset afterwards with:  git checkout tests/labs/healer-lab.spec.ts
 */
test.describe('Healer lab', { tag: '@lab' }, () => {
  // Bug 1: stale locator. The button's accessible name is "Open search", not "Search".
  test('search for a product', async ({ page }) => {
    await page.goto('/#/search');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.locator('#searchQuery input').fill('banana');
    await page.locator('#searchQuery input').press('Enter');
    await expect(page.locator('mat-card').first()).toContainText(/banana/i);
  });

  // Bug 2: wrong expected text. The real error message is "Invalid email or password."
  test('wrong password shows an error', async ({ page }) => {
    await page.goto('/#/login');
    await page.locator('#email').fill('nobody@juice-sh.op');
    await page.locator('#password').fill('nope');
    await page.locator('#loginButton').click();
    await expect(page.getByText('Wrong credentials')).toBeVisible();
  });

  // Bug 3: wrong URL assumption. The basket lives at /#/basket and needs a login, so this lands elsewhere.
  test('basket page lists items', async ({ loggedInPage: page }) => {
    await page.goto('/#/cart');
    await expect(page.getByRole('heading', { name: /Your Basket/ })).toBeVisible();
  });
});
