import { test, expect } from '@fixtures';

/**
 * Seed for the Playwright Test Agents (planner / generator).
 * The agents run THIS test first and then explore from the page it leaves behind, so it decides
 * the starting state: our fixtures (welcome banner + cookie notice dismissed) and a logged-in user.
 * Generated tests copy its imports, so they get our fixtures and page objects too.
 */
test.describe('Seed', () => {
  test('seed', async ({ loggedInPage: page, searchPage }) => {
    await searchPage.open();
    await expect(page).toHaveURL(/#\/search/);
  });
});
