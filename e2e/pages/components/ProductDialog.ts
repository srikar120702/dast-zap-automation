import { expect, type Locator } from '@playwright/test';

/** The product-details dialog. Scoped to its root locator, so every lookup stays inside the dialog. */
export class ProductDialog {
  readonly reviewInput: Locator;
  readonly sendReview: Locator;
  readonly closeButton: Locator;

  constructor(readonly root: Locator) {
    this.reviewInput = root.getByLabel('Text field to review a product');
    this.sendReview = root.getByRole('button', { name: 'Send the review' });
    this.closeButton = root.getByRole('button', { name: 'Close Dialog' });
  }

  async writeReview(text: string): Promise<void> {
    await this.reviewInput.fill(text);
    await this.sendReview.click();
  }

  async close(): Promise<void> {
    await this.closeButton.click();
    await expect(this.root).toBeHidden();
  }
}
