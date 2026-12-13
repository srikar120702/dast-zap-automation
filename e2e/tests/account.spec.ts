import { test, expect } from '@fixtures';
import { uniqueEmail } from '@utils/data';

test.describe('Account module', { tag: '@account' }, () => {
  test('register a new user via the UI', async ({ page, registerPage }) => {
    const password = `Pw!${Date.now() % 1e8}`;          // Juice Shop allows 5-20 chars
    await registerPage.register({ email: uniqueEmail('reg'), password });
    await expect(page).toHaveURL(/#\/login/);
  });

  test('login with valid credentials', async ({ loginPage, searchPage, user }) => {
    await loginPage.loginAndExpectSuccess(user.email, user.password);
    await searchPage.nav.openAccountMenu();
    await expect(searchPage.nav.accountMenu).toContainText(user.email);
  });

  test('login with a wrong password is rejected', async ({ loginPage, user }) => {
    await loginPage.login(user.email, 'definitely-wrong');
    await expect(loginPage.error).toBeVisible();
  });

  test('change the password of a fresh user', async ({ api, loginPage, changePasswordPage }) => {
    const fresh = { email: uniqueEmail('pw'), password: 'OldPassw0rd!' };
    await api.register(fresh);                                    // arrange through the API: fast
    await loginPage.loginAndExpectSuccess(fresh.email, fresh.password);
    await changePasswordPage.changePassword(fresh.password, 'NewPassw0rd!');
    await changePasswordPage.expectToast(/password was successfully changed/i);
  });
});
