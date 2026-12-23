import { expect, type Locator, type Page } from '@playwright/test';

export type Product = { name: string; price: number; discounted: boolean };

export function parsePrice(text: string): number {
  const match = text.replace(/\s/g, '').match(/\d+(?:[.,]\d{1,2})?/);
  if (!match) throw new Error(`Не удалось прочитать цену: ${text}`);
  return Math.round(Number(match[0].replace(',', '.')) * 100);
}

function xpathLiteral(value: string): string {
  if (!value.includes("'")) return `'${value}'`;
  if (!value.includes('"')) return `"${value}"`;
  return `concat(${value.split("'").map(part => `'${part}'`).join(`, "'", `)})`;
}

export class CatalogPage {
  constructor(private readonly page: Page) {}

  // XPath выбирает названия рядом с ценой и кнопкой покупки.
  private get titles(): Locator {
    return this.page.locator(
      'xpath=//div[following-sibling::div[1]//span[contains(@class,"product_price")] and following-sibling::button[normalize-space(.)="Купить"]]',
    );
  }

  async products(): Promise<Product[]> {
    await expect(this.titles.first()).toBeVisible();
    const result: Product[] = [];
    for (const title of await this.titles.all()) {
      const name = (await title.innerText()).trim();
      const price = title.locator('xpath=following-sibling::div[1]//span[contains(@class,"product_price")]');
      const discounted = await price.locator('s').count() > 0;
      const currentPrice = await price.evaluate(el => {
        const clone = el.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('s').forEach(node => node.remove());
        return clone.textContent ?? '';
      });
      result.push({ name, price: parsePrice(currentPrice), discounted });
    }
    return result;
  }

  async add(product: Product): Promise<void> {
    const title = this.page.locator(`xpath=//div[normalize-space(text())=${xpathLiteral(product.name)}]`);
    const button = title.locator('xpath=following-sibling::button[normalize-space(.)="Купить"][1]');
    await button.click();
  }
}
