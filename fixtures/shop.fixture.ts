import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { CatalogPage } from '../pages/catalog.page';
import { CartPage } from '../pages/cart.page';

type Shop = { catalog: CatalogPage; cart: CartPage };

export const test = base.extend<{ shop: Shop }>({
  shop: async ({ page }, use) => {
    await new LoginPage(page).login();
    const cart = new CartPage(page);
    await cart.clear();
    await cart.expectCount(0);
    await use({ catalog: new CatalogPage(page), cart });
  },
});
export { expect } from '@playwright/test';
