import { test as base, expect, type Page } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { RegisterPage } from '@pages/RegisterPage';
import { SearchPage } from '@pages/SearchPage';
import { BasketPage } from '@pages/BasketPage';
import { ContactPage } from '@pages/ContactPage';
import { ComplaintPage } from '@pages/ComplaintPage';
import { ChangePasswordPage } from '@pages/ChangePasswordPage';
import { AddressPage } from '@pages/checkout/AddressPage';
import { DeliveryPage } from '@pages/checkout/DeliveryPage';
import { PaymentPage } from '@pages/checkout/PaymentPage';
import { OrderSummaryPage } from '@pages/checkout/OrderSummaryPage';
import { JuiceShopApi } from '@api/JuiceShopApi';
import { requireEnv, type Credentials } from '@utils/data';

/**
 * Fixtures = dependency injection for tests. A test asks for `{ loginPage }` in its arguments and
 * Playwright builds it (lazily: only fixtures a test asks for are created), then tears it down after.
 * The type parameter tells TypeScript what each fixture is, so `loginPage.` autocompletes.
 */
type PageObjects = {
  loginPage: LoginPage;
  registerPage: RegisterPage;
  searchPage: SearchPage;
  basketPage: BasketPage;
  contactPage: ContactPage;
  complaintPage: ComplaintPage;
  changePasswordPage: ChangePasswordPage;
  checkout: { address: AddressPage; delivery: DeliveryPage; payment: PaymentPage; summary: OrderSummaryPage };
};

type AppFixtures = {
  api: JuiceShopApi;
  /** A page already logged in through the UI as the scan user (login traffic is part of the DAST run). */
  loggedInPage: Page;
};

type WorkerFixtures = {
  /** The scan user. Worker-scoped: computed once per worker process, not once per test. */
  user: Credentials;
};

export const test = base.extend<PageObjects & AppFixtures, WorkerFixtures>({
  user: [async ({}, use) => {
    await use({ email: requireEnv('JS_USER'), password: requireEnv('JS_PASS') });
  }, { scope: 'worker' }],

  // Override the built-in `context` fixture: pre-dismiss the welcome banner and cookie notice
  context: async ({ context, baseURL }, use) => {
    await context.addCookies([
      { name: 'welcomebanner_status', value: 'dismiss', url: baseURL! },
      { name: 'cookieconsent_status', value: 'dismiss', url: baseURL! },
    ]);
    await use(context);
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  registerPage: async ({ page }, use) => use(new RegisterPage(page)),
  searchPage: async ({ page }, use) => use(new SearchPage(page)),
  basketPage: async ({ page }, use) => use(new BasketPage(page)),
  contactPage: async ({ page }, use) => use(new ContactPage(page)),
  complaintPage: async ({ page }, use) => use(new ComplaintPage(page)),
  changePasswordPage: async ({ page }, use) => use(new ChangePasswordPage(page)),
  checkout: async ({ page }, use) =>
    use({
      address: new AddressPage(page),
      delivery: new DeliveryPage(page),
      payment: new PaymentPage(page),
      summary: new OrderSummaryPage(page),
    }),

  api: async ({ request }, use) => use(new JuiceShopApi(request)),

  loggedInPage: async ({ page, loginPage, user }, use) => {
    await loginPage.loginAndExpectSuccess(user.email, user.password);
    await use(page);
  },
});

export { expect };
