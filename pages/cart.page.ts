import { expect, type Page } from '@playwright/test';
import type { Product } from './catalog.page';

export type CartLine = { product: Product; quantity: number };

export class CartPage {
  constructor(private readonly page: Page) {}

  async clear(): Promise<void> {
    // Запрос использует cookies текущего браузерного контекста.
    const response = await this.page.request.post('/basket/clear');
    expect(response.ok(), `Очистка корзины: HTTP ${response.status()}`).toBeTruthy();
    await this.page.reload();
  }

  async expectCount(count: number): Promise<void> {
    await expect(this.page.locator('#basketContainer .basket-count-items')).toHaveText(String(count));
  }

  async open(): Promise<void> {
    await this.page.locator('#dropdownBasket').click();
    await expect(this.page.locator('[aria-labelledby="dropdownBasket"]')).toBeVisible();
  }

  async expectPreview(lines: CartLine[]): Promise<void> {
    const popup = this.page.locator('[aria-labelledby="dropdownBasket"]');
    for (const { product } of lines) {
      const row = popup.locator('.basket-item').filter({ hasText: product.name });
      await expect(row.locator('.basket-item-name')).toHaveText(product.name);
      await expect(row.locator('.basket-item-price')).toHaveText(
        new RegExp(`^${formatPricePattern(product.price)}\\s*₽$`),
      );
    }
    const total = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
    await expect(popup.locator('.basket-total')).toHaveText(
      new RegExp(`^${formatPricePattern(total)}\\s*₽$`),
    );
  }

  async goToCart(): Promise<void> {
    await this.page.locator('[aria-labelledby="dropdownBasket"] [href="/basket"]').click();
    await expect(this.page).toHaveURL(/\/basket\/?(?:[?#].*)?$/);
    await expect(this.page.getByRole('heading', { name: /корзина/i })).toBeVisible();
  }
}

function formatPricePattern(cents: number): string {
  const rubles = Math.floor(cents / 100);
  const fraction = cents % 100;
  return `${rubles}${fraction ? `[.,]${String(fraction).padStart(2, '0')}` : '(?:[.,]00)?'}`;
}
