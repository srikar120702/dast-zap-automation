import { BasePage } from '../BasePage';

export class DeliveryPage extends BasePage {
  protected readonly path = '/#/delivery-method';

  readonly options = this.page.getByRole('row').getByRole('radio');
  readonly proceed = this.page.getByRole('button', { name: /Proceed to delivery method selection|Continue/ });

  async chooseFirstAndContinue(): Promise<void> {
    await this.options.first().check();
    await this.proceed.click();
  }
}
