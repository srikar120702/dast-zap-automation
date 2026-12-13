import type { Locator, Page } from '@playwright/test';

/** A *component* object: a piece of UI shared by many pages. Pages compose it instead of inheriting it. */
export class NavBar {
  readonly accountButton: Locator;
  readonly accountMenu: Locator;
  readonly searchButton: Locator;
  readonly searchInput: Locator;

  constructor(private readonly page: Page) {
    this.accountButton = page.locator('#navbarAccount');
    this.accountMenu = page.getByRole('menu');
    this.searchButton = page.getByRole('button', { name: 'Open search' });
    this.searchInput = page.locator('#searchQuery input, input[aria-label*="search" i]').first();
  }

  async openAccountMenu(): Promise<void> {
    await this.accountButton.click();
  }

  async search(term: string): Promise<void> {
    await this.searchButton.click();
    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
  }
}
