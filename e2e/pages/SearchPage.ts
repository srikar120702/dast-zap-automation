import { BasePage } from './BasePage';
import { NavBar } from './components/NavBar';
import { ProductDialog } from './components/ProductDialog';

/** The product list ("/#/search"), which is also where the home page lands. */
export class SearchPage extends BasePage {
  protected readonly path = '/#/search';

  readonly nav = new NavBar(this.page);
  readonly productCards = this.page.locator('mat-card');
  readonly addToBasketButtons = this.page.getByRole('button', { name: 'Add to Basket' });

  async addFirstProductToBasket(): Promise<void> {
    await this.addToBasketButtons.first().click();
    await this.expectToast(/into basket|Added another/i);
  }

  /** Opens a product and returns the dialog object: a fluent POM, the method hands you the next object. */
  async openProduct(index = 0): Promise<ProductDialog> {
    await this.productCards.locator('img').nth(index).click();
    const dialog = new ProductDialog(this.page.locator('mat-dialog-container'));
    await dialog.root.waitFor();
    return dialog;
  }
}
