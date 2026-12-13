import { expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  protected readonly path = '/#/login';

  readonly email = this.page.locator('#email');
  readonly password = this.page.locator('#password');
  readonly submit = this.page.locator('#loginButton');
  readonly error = this.page.getByText('Invalid email or password.');

  async login(email: string, password: string): Promise<void> {
    await this.open();
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
  }

  /** login + assert we landed on the product list */
  async loginAndExpectSuccess(email: string, password: string): Promise<void> {
    await this.login(email, password);
    await expect(this.page).toHaveURL(/#\/search/);
  }
}
