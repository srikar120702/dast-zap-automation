import { test, expect } from '@fixtures';

test.describe('Catalog module', { tag: '@catalog' }, () => {
  test('browse products on the home page', async ({ searchPage }) => {
    await searchPage.open();
    await expect(searchPage.productCards.first()).toBeVisible();
    expect(await searchPage.productCards.count()).toBeGreaterThan(5);
  });

  test('search products from the search bar', async ({ page, searchPage }) => {
    await searchPage.open();
    await searchPage.nav.search('apple');
    await expect(page).toHaveURL(/search\?q=apple/);
    await expect(searchPage.productCards.first()).toContainText(/apple/i);
  });

  test('open product details and reviews', async ({ searchPage }) => {
    await searchPage.open();
    const dialog = await searchPage.openProduct(0);
    await expect(dialog.root).toContainText(/Reviews/);
    await dialog.close();
  });

  test('product API: list and search', async ({ api }) => {
    expect((await api.products()).length).toBeGreaterThan(5);
    expect((await api.searchProducts('juice')).length).toBeGreaterThan(0);
  });
});
