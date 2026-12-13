import { BasePage } from '../BasePage';
import type { Card } from '@utils/data';

export class PaymentPage extends BasePage {
  protected readonly path = '/#/payment/shop';

  readonly addCard = this.page.getByText('Add new card');
  readonly submit = this.page.locator('#submitButton');
  readonly proceed = this.page.getByRole('button', { name: /Proceed to review/ });

  async addCardAndSelect(card: Card): Promise<void> {
    await this.addCard.click();
    await this.page.getByLabel('Name').fill(card.name);
    await this.page.getByLabel('Card Number').fill(card.number);
    await this.page.getByLabel('Expiry Month').selectOption(card.expiryMonth);
    await this.page.getByLabel('Expiry Year').selectOption(card.expiryYear);
    await this.submit.click();
    await this.page.getByRole('row').filter({ hasText: card.number.slice(-4) }).first().getByRole('radio').check();
    await this.proceed.click();
  }
}
