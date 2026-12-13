import { expect } from '@playwright/test';
import { BasePage } from '../BasePage';
import type { Address } from '@utils/data';

export class AddressPage extends BasePage {
  protected readonly path = '/#/address/select';

  readonly addNew = this.page.getByRole('button', { name: 'Add New Address' });
  readonly submit = this.page.locator('#submitButton');
  readonly proceed = this.page.getByRole('button', { name: /Proceed to payment selection|Continue/ });

  // Record<keyof Address, string>: the compiler forces one placeholder per Address field
  private static readonly placeholders: Record<keyof Address, string> = {
    name: 'Please provide a name.',
    country: 'Please provide a country.',
    mobile: 'Please provide a mobile number.',
    zip: 'Please provide a ZIP code.',
    street: 'Please provide an address.',
    city: 'Please provide a city.',
    state: 'Please provide a state.',
  };

  async addAddress(address: Address): Promise<void> {
    await this.addNew.click();
    for (const [field, placeholder] of Object.entries(AddressPage.placeholders)) {
      await this.page.getByPlaceholder(placeholder).fill(address[field as keyof Address]);
    }
    await this.submit.click();
    await expect(this.page).toHaveURL(/address\/select/);
  }

  async selectAndContinue(name: string): Promise<void> {
    await this.page.getByRole('row').filter({ hasText: name }).first().getByRole('radio').check();
    await this.proceed.click();
  }
}
