import { expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { solveCaptcha } from '@utils/data';

export class ContactPage extends BasePage {
  protected readonly path = '/#/contact';

  readonly comment = this.page.locator('#comment');
  readonly rating = this.page.locator('#rating input[type="range"]').first();
  readonly captcha = this.page.locator('#captcha');
  readonly captchaAnswer = this.page.locator('#captchaControl');
  readonly submit = this.page.locator('#submitButton');

  async sendFeedback(text: string, stars = 3): Promise<void> {
    await this.open();
    await this.comment.fill(text);
    await this.rating.focus();
    for (let i = 0; i < stars; i++) await this.rating.press('ArrowRight');
    await expect(this.captcha).toHaveText(/\d/);          // captcha is loaded asynchronously
    await this.captchaAnswer.fill(solveCaptcha((await this.captcha.textContent()) ?? ''));
    await this.submit.click();
  }
}
