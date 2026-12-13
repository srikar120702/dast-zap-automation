import { test as setup, expect } from '@playwright/test';
import { JuiceShopApi } from '@api/JuiceShopApi';
import { requireEnv } from '@utils/data';

/**
 * Setup *project* (see playwright.config.ts `dependencies`): runs before every other test.
 * Juice Shop keeps data in memory, so the scan user disappears on restart: create it if missing.
 */
setup('scan user exists', async ({ request }) => {
  const user = { email: requireEnv('JS_USER'), password: requireEnv('JS_PASS') };
  const res = await request.post('/api/Users', {
    data: { ...user, passwordRepeat: user.password, securityQuestion: { id: 1 }, securityAnswer: 'dast' },
  });
  expect([201, 400], 'register: 201 created or 400 already exists').toContain(res.status());
  await new JuiceShopApi(request).login(user);                 // fails the setup if the password is wrong
});
