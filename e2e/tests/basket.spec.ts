import { test, expect } from '@fixtures';
import { buildAddress, buildCard } from '@utils/data';

test.describe('Basket module', { tag: '@basket' }, () => {
  test('add a product to the basket', async ({ loggedInPage: _, searchPage, basketPage }) => {
    await searchPage.open();
    await searchPage.addFirstProductToBasket();
    await basketPage.open();
    await expect(basketPage.rows.first()).toBeVisible();
  });

  test('change item quantity via the basket API', async ({ api, user }) => {
    const session = await api.login(user);
    await api.addToBasket(session, 1);                           // false if already there: fine
    const item = (await api.basket(session)).Products[0]?.BasketItem;
    expect(item, 'basket should not be empty').toBeDefined();
    const updated = await api.setQuantity(session, item!.id, 2);
    expect(updated.quantity).toBe(2);
  });

  test('checkout: address, delivery, payment and order', async ({ loggedInPage: page, searchPage, basketPage, checkout }) => {
    const address = buildAddress();

    // test.step groups actions in the report/trace/UI mode, so a failure says WHICH stage broke
    await test.step('add a product and go to checkout', async () => {
      await searchPage.open();
      await searchPage.addFirstProductToBasket();
      await basketPage.open();
      await basketPage.checkout();
    });

    await test.step('address', async () => {
      await expect(page).toHaveURL(/address\/select/);
      await checkout.address.addAddress(address);
      await checkout.address.selectAndContinue(address.name);
    });

    await test.step('delivery', async () => {
      await expect(page).toHaveURL(/delivery-method/);
      await checkout.delivery.chooseFirstAndContinue();
    });

    await test.step('payment', async () => {
      await expect(page).toHaveURL(/payment\/shop/);
      await checkout.payment.addCardAndSelect(buildCard());
    });

    await test.step('review and place order', async () => {
      await expect(page).toHaveURL(/order-summary/);
      await checkout.summary.placeOrder.click();
      await expect(page).toHaveURL(/order-completion/);
      await expect(checkout.summary.thankYou).toBeVisible();
    });
  });
});
