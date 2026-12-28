import { test } from 'node:test';
import assert from 'node:assert/strict';

class FakeStorage {
  private data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) ?? null) : null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, String(value));
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  clear(): void {
    this.data.clear();
  }
}

class FakeWindow extends EventTarget {
  localStorage = new FakeStorage();
}

const fakeWindow = new FakeWindow();
(globalThis as unknown as { window: FakeWindow }).window = fakeWindow;

const {
  addItem,
  itemKey,
  readCart,
  removeItem,
  updateQty,
} = await import('../src/scripts/cart-store');

const base = {
  slug: 'vaza',
  title: 'Váza',
  price: 400,
  image: '/vaza.jpg',
  alt: 'Váza',
};

test('itemKey distinguishes variants of the same product', () => {
  assert.equal(itemKey({ slug: 'vaza' }), 'vaza');
  assert.equal(itemKey({ slug: 'vaza', variant: 'Malá' }), 'vaza::Malá');
});

test('cart stores variants as separate rows and merges matching variants', () => {
  fakeWindow.localStorage.clear();

  addItem({ ...base, variant: 'Malá', max: 2 }, 1);
  addItem({ ...base, variant: 'Velká', price: 550, max: 0 }, 1);
  addItem({ ...base, variant: 'Malá', max: 2 }, 1);
  addItem({ ...base, max: 1 }, 1);

  const cart = readCart();
  assert.equal(cart.length, 3);
  assert.deepEqual(
    cart.map((item) => [itemKey(item), item.qty, item.price]),
    [
      ['vaza::Malá', 2, 400],
      ['vaza::Velká', 1, 550],
      ['vaza', 1, 400],
    ],
  );
});

test('cart enforces max per variant and updates/removes by key', () => {
  fakeWindow.localStorage.clear();

  addItem({ ...base, variant: 'Malá', max: 2 }, 1);
  addItem({ ...base, variant: 'Malá', max: 2 }, 2);
  addItem({ ...base, variant: 'Velká', price: 550 }, 1);

  assert.equal(readCart().find((i) => itemKey(i) === 'vaza::Malá')?.qty, 2);

  updateQty('vaza::Malá', 10);
  assert.equal(readCart().find((i) => itemKey(i) === 'vaza::Malá')?.qty, 2);

  removeItem('vaza::Malá');
  const remaining = readCart();
  assert.equal(remaining.length, 1);
  assert.equal(itemKey(remaining[0]), 'vaza::Velká');
});

test('readCart tolerates old entries without variant', () => {
  fakeWindow.localStorage.clear();
  fakeWindow.localStorage.setItem(
    'ns-keramika-cart-v1',
    JSON.stringify([{ ...base, qty: 3 }]),
  );
  const cart = readCart();
  assert.equal(cart.length, 1);
  assert.equal(cart[0].variant, undefined);
  assert.equal(itemKey(cart[0]), 'vaza');
});
