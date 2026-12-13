import { BasePage } from '../BasePage';

export class OrderSummaryPage extends BasePage {
  protected readonly path = '/#/order-summary';

  readonly placeOrder = this.page.locator('#checkoutButton');
  readonly thankYou = this.page.getByText(/Thank you for your purchase/i);
}
