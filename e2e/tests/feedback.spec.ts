import { test, expect } from '@fixtures';

test.describe('Feedback module', { tag: '@feedback' }, () => {
  test('submit customer feedback with captcha', async ({ contactPage }) => {
    await contactPage.sendFeedback(`DAST feedback ${Date.now()}`, 3);
    await contactPage.expectToast(/Thank you for your feedback/i);
  });

  test('file a complaint', async ({ loggedInPage: _, complaintPage, user }) => {
    const saved = await complaintPage.fileComplaint(`DAST complaint ${Date.now()}`, user.email);
    expect(saved.status()).toBe(201);
    await complaintPage.expectToast(/Customer support will get in touch/i);
  });

  test('write a product review', async ({ loggedInPage: _, searchPage }) => {
    await searchPage.open();
    const dialog = await searchPage.openProduct(0);
    await dialog.writeReview(`DAST review ${Date.now()}`);
    await searchPage.expectToast(/review has been saved/i);
  });

  test('feedback API with captcha', async ({ api }) => {
    expect(await api.sendFeedback('DAST API feedback', 4)).toBe(201);
  });
});
