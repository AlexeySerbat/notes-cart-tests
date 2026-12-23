import { test, expect } from '../fixtures/shop.fixture';
import type { Product } from '../pages/catalog.page';
import type { CartLine } from '../pages/cart.page';

function choose(products: Product[], discounted: boolean): Product {
  const product = products.find(item => item.discounted === discounted);
  if (!product) throw new Error(`В каталоге нет товара: скидка = ${discounted}`);
  return product;
}

test.describe('Переход в корзину', () => {
  test('1. Пустая корзина', async ({ shop }) => {
    await test.step('Открыть окно пустой корзины', async () => {
      await shop.cart.open();
      await shop.cart.expectPreview([]);
    });
    await test.step('Перейти на страницу корзины', () => shop.cart.goToCart());
  });

  for (const discounted of [false, true]) {
    test(`${discounted ? '3. Один акционный товар' : '2. Один товар без скидки'}`, async ({ shop }) => {
      const product = choose(await shop.catalog.products(), discounted);
      await test.step('Добавить товар и проверить счётчик', async () => {
        await shop.catalog.add(product);
        await shop.cart.expectCount(1);
      });
      await test.step('Проверить название, цену и сумму в окне', async () => {
        await shop.cart.open();
        await shop.cart.expectPreview([{ product, quantity: 1 }]);
      });
      await test.step('Перейти на страницу корзины', () => shop.cart.goToCart());
    });
  }

  test('4. Девять разных товаров', async ({ shop }) => {
    const products = await shop.catalog.products();
    const promo = choose(products, true);
    const unique = [...new Map(products.map(p => [p.name, p])).values()];
    const selected = [promo, ...unique.filter(p => p.name !== promo.name)].slice(0, 9);
    expect(selected, 'Для сценария нужны девять разных товаров').toHaveLength(9);
    await test.step('Подготовить корзину с одним акционным товаром', async () => {
      await shop.catalog.add(promo);
      await shop.cart.expectCount(1);
    });
    await test.step('Добавить ещё восемь разных товаров', async () => {
      for (const [index, product] of selected.slice(1).entries()) {
        await shop.catalog.add(product);
        await shop.cart.expectCount(index + 2);
      }
      await shop.cart.expectCount(9);
    });
    await test.step('Проверить товары и общую сумму в окне', async () => {
      await shop.cart.open();
      await shop.cart.expectPreview(selected.map(product => ({ product, quantity: 1 })));
    });
    await test.step('Перейти на страницу корзины', () => shop.cart.goToCart());
  });

  test('5. Девять экземпляров одного акционного товара', async ({ shop }) => {
    const product = choose(await shop.catalog.products(), true);
    const lines: CartLine[] = [{ product, quantity: 9 }];
    await test.step('Добавить девять экземпляров', async () => {
      for (let count = 1; count <= 9; count++) {
        await shop.catalog.add(product);
        await shop.cart.expectCount(count);
      }
    });
    await test.step('Проверить цену и сумму с учётом количества', async () => {
      await shop.cart.open();
      await shop.cart.expectPreview(lines);
    });
    await test.step('Перейти на страницу корзины', () => shop.cart.goToCart());
  });
});
