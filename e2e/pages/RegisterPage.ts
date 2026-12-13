import { expect } from '@playwright/test';
import { BasePage } from './BasePage';
import type { Credentials } from '@utils/data';

export class RegisterPage extends BasePage {
  protected readonly path = '/#/register';

  readonly email = this.page.locator('#emailControl');
  readonly password = this.page.locator('#passwordControl');
  readonly repeatPassword = this.page.locator('#repeatPasswordControl');
  readonly securityQuestion = this.page.locator('#securityQuestionControl');
  readonly securityAnswer = this.page.locator('#securityAnswerControl');
  readonly submit = this.page.locator('#registerButton');

  override async open(): Promise<void> {
    // the security-question options come from this API call; wait for it before touching the form
    const questions = this.page.waitForResponse(/\/api\/SecurityQuestions/);
    await super.open();
    await questions;
  }

  async register({ email, password }: Credentials, answer = 'dast'): Promise<void> {
    await this.open();
    await this.email.fill(email);
    await this.password.fill(password);
    await this.repeatPassword.fill(password);
    // the mat-select sometimes ignores the first click while Angular is still rendering: retry until it opens
    await expect(async () => {
      await this.securityQuestion.click();
      await expect(this.page.locator('mat-option').first()).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });
    await this.page.locator('mat-option').first().click();
    await this.securityAnswer.fill(answer);
    await expect(this.submit).toBeEnabled();
    await this.submit.click();
  }
}
