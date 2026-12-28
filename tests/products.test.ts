import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  badgeClass,
  badgeText,
  displayPrice,
  firstAvailableVariant,
  getVariants,
  hasVariants,
  isProductAvailable,
  maxForCart,
  stockText,
  variantAvailable,
  variantBadgeClass,
  variantBadgeText,
  variantMaxForCart,
  variantStockText,
} from '../src/lib/products';
import { fakeProduct } from './product-helpers';

const variants = [
  { label: 'Malá – modrá', price: 320, stock: 3 },
  { label: 'Velká – bílá', price: 450, stock: 0 },
];

test('legacy product without variants keeps the original texts', () => {
  const inStock = fakeProduct({ price: 400, status: 'in_stock', stock: 5 });
  assert.equal(stockText(inStock), 'Skladem 5 ks');
  assert.equal(badgeText(inStock), 'Skladem 5 ks');
  assert.equal(badgeClass(inStock), 'badge');
  assert.equal(maxForCart(inStock), 5);
  assert.equal(displayPrice(inStock), '400 Kč');
  assert.equal(isProductAvailable(inStock), true);
  assert.equal(hasVariants(inStock), false);
  assert.deepEqual(getVariants(inStock), []);

  const inStockZero = fakeProduct({ price: 400, status: 'in_stock', stock: 0 });
  assert.equal(stockText(inStockZero), 'Skladem');
  assert.equal(badgeText(inStockZero), 'Skladem');
  assert.equal(maxForCart(inStockZero), 0);
  assert.equal(isProductAvailable(inStockZero), true);

  const soldOut = fakeProduct({ price: 400, status: 'sold_out', stock: 0 });
  assert.equal(stockText(soldOut), 'Vyprodáno');
  assert.equal(badgeText(soldOut), 'Vyprodáno');
  assert.equal(badgeClass(soldOut), 'badge badge-sold');
  assert.equal(isProductAvailable(soldOut), false);
});

test('made-to-order uses the default 3 weeks when no lead time is set', () => {
  const product = fakeProduct({ price: 500, status: 'made_to_order', stock: 0 });
  assert.equal(stockText(product), 'Na objednávku (cca 3 týdny)');
  assert.equal(badgeText(product), 'Na objednávku');
  assert.equal(badgeClass(product), 'badge badge-order');
  assert.equal(maxForCart(product), 0);
  assert.equal(isProductAvailable(product), true);
});

test('made-to-order shows the product-specific lead time', () => {
  const product = fakeProduct({
    price: 500,
    status: 'made_to_order',
    stock: 0,
    leadTime: 'cca 2 týdny',
  });
  assert.equal(stockText(product), 'Na objednávku (cca 2 týdny)');

  const blank = fakeProduct({
    price: 500,
    status: 'made_to_order',
    stock: 0,
    leadTime: '   ',
  });
  assert.equal(stockText(blank), 'Na objednávku (cca 3 týdny)');
});

test('variants override product price, stock and availability', () => {
  const product = fakeProduct({ status: 'in_stock', stock: 99, variants });
  assert.equal(hasVariants(product), true);
  assert.equal(displayPrice(product), 'od 320 Kč');
  assert.equal(stockText(product), 'Skladem 3 ks');
  assert.equal(badgeText(product), 'Skladem');
  assert.equal(badgeClass(product), 'badge');
  assert.equal(maxForCart(product), 0);
  assert.equal(isProductAvailable(product), true);
});

test('variant price shows a single price when all variants cost the same', () => {
  const product = fakeProduct({
    variants: [
      { label: 'Malá', price: 400, stock: 1 },
      { label: 'Velká', price: 400, stock: 0 },
    ],
  });
  assert.equal(displayPrice(product), '400 Kč');
});

test('variant availability and texts', () => {
  const inStock = fakeProduct({ status: 'in_stock', variants });
  assert.equal(variantAvailable(inStock, variants[0]), true);
  assert.equal(variantAvailable(inStock, variants[1]), false);
  assert.equal(variantStockText(inStock, variants[0]), 'Skladem 3 ks');
  assert.equal(variantStockText(inStock, variants[1]), 'Vyprodáno');
  assert.equal(variantBadgeText(inStock, variants[0]), 'Skladem');
  assert.equal(variantBadgeText(inStock, variants[1]), 'Vyprodáno');
  assert.equal(variantBadgeClass(inStock, variants[0]), 'badge');
  assert.equal(variantBadgeClass(inStock, variants[1]), 'badge badge-sold');
  assert.equal(variantMaxForCart(inStock, variants[0]), 3);
  assert.equal(variantMaxForCart(inStock, variants[1]), 0);

  const madeToOrder = fakeProduct({
    status: 'made_to_order',
    leadTime: '4 týdny',
    variants,
  });
  assert.equal(variantAvailable(madeToOrder, variants[1]), true);
  assert.equal(variantStockText(madeToOrder, variants[1]), 'Na objednávku (4 týdny)');
  assert.equal(variantBadgeText(madeToOrder, variants[1]), 'Na objednávku');
  assert.equal(variantBadgeClass(madeToOrder, variants[1]), 'badge badge-order');
  assert.equal(variantMaxForCart(madeToOrder, variants[1]), 0);
  assert.equal(isProductAvailable(madeToOrder), true);
  assert.equal(stockText(madeToOrder), 'Skladem 3 ks');
  assert.equal(badgeText(madeToOrder), 'Skladem');
  assert.equal(badgeClass(madeToOrder), 'badge');

  const soldOut = fakeProduct({ status: 'sold_out', variants });
  assert.equal(variantAvailable(soldOut, variants[0]), false);
  assert.equal(isProductAvailable(soldOut), false);
  assert.equal(badgeClass(soldOut), 'badge badge-sold');
});

test('variant products with no stock left anywhere are sold out', () => {
  const product = fakeProduct({
    status: 'in_stock',
    variants: [
      { label: 'A', price: 300, stock: 0 },
      { label: 'B', price: 350, stock: 0 },
    ],
  });
  assert.equal(stockText(product), 'Vyprodáno');
  assert.equal(badgeText(product), 'Vyprodáno');
  assert.equal(badgeClass(product), 'badge badge-sold');
  assert.equal(isProductAvailable(product), false);

  const madeToOrder = fakeProduct({
    status: 'made_to_order',
    leadTime: '2 týdny',
    variants: [
      { label: 'A', price: 300, stock: 0 },
      { label: 'B', price: 350, stock: 0 },
    ],
  });
  assert.equal(stockText(madeToOrder), 'Na objednávku (2 týdny)');
  assert.equal(badgeText(madeToOrder), 'Na objednávku');
  assert.equal(badgeClass(madeToOrder), 'badge badge-order');
  assert.equal(isProductAvailable(madeToOrder), true);
  assert.equal(firstAvailableVariant(madeToOrder)?.label, 'A');
});

test('firstAvailableVariant prefers a variant in stock', () => {
  const product = fakeProduct({ status: 'in_stock', variants });
  assert.equal(firstAvailableVariant(product)?.label, 'Malá – modrá');
  assert.equal(firstAvailableVariant(fakeProduct({ price: 100 })), null);
});
