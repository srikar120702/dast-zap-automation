import { expect, type Response } from '@playwright/test';
import { BasePage } from './BasePage';

export class ComplaintPage extends BasePage {
  protected readonly path = '/#/complain';

  readonly customer = this.page.getByLabel('Text field for the mail address of the user');
  readonly message = this.page.locator('#complaintMessage');
  readonly submit = this.page.locator('#submitButton');

  /** Returns the POST /api/Complaints response so the test can assert on it. */
  async fileComplaint(text: string, expectedCustomer: string): Promise<Response> {
    await this.open();
    // the Customer field is filled asynchronously from /rest/user/whoami; wait so the form isn't reset under us
    await expect(this.customer).toHaveValue(expectedCustomer);
    await this.message.fill(text);
    await expect(this.submit).toBeEnabled();
    const saved = this.page.waitForResponse(r => r.url().includes('/api/Complaints') && r.request().method() === 'POST');
    await this.submit.click();
    return saved;
  }
}
