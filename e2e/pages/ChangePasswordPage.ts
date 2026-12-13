import { BasePage } from './BasePage';

export class ChangePasswordPage extends BasePage {
  protected readonly path = '/#/privacy-security/change-password';

  readonly current = this.page.locator('#currentPassword');
  readonly next = this.page.locator('#newPassword');
  readonly repeat = this.page.locator('#newPasswordRepeat');
  readonly submit = this.page.locator('#changeButton');

  async changePassword(oldPw: string, newPw: string): Promise<void> {
    await this.open();
    await this.current.fill(oldPw);
    await this.next.fill(newPw);
    await this.repeat.fill(newPw);
    await this.submit.click();
  }
}
