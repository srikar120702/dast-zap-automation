import { BasePage } from './BasePage';

export class BasketPage extends BasePage {
  protected readonly path = '/#/basket';

  readonly rows = this.page.locator('mat-row');
  readonly checkoutButton = this.page.locator('#checkoutButton');

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
