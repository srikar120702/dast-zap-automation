import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Every page object extends this. `abstract` = cannot be instantiated itself,
 * and subclasses MUST provide `path`. `protected` = visible to subclasses, not to tests.
 */
export abstract class BasePage {
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto(this.path);
  }

  /** Angular snack-bar toast ("Placed X into basket", "Thank you for your feedback" ...) */
  get toast(): Locator {
    return this.page.locator('simple-snack-bar, .mat-mdc-snack-bar-label').first();
  }

  async expectToast(text: string | RegExp): Promise<void> {
    await expect(this.page.getByText(text).first()).toBeVisible();
  }
}
