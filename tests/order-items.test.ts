import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveOrderItems } from '../src/lib/order-items';

const products = [
  {
    id: 'hrnek',
    data: {
      title: 'Hrnek',
      price: 300,
      status: 'in_stock' as const,
      stock: 2,
    },
  },
  {
    id: 'na-objednavku',
    data: {
      title: 'Mísa na objednávku',
      price: 900,
      status: 'made_to_order' as const,
      stock: 0,
      leadTime: '4 týdny',
    },
  },
  {
    id: 'vyprodano',
    data: {
      title: 'Vyprodaný svícen',
      price: 250,
      status: 'sold_out' as const,
      stock: 0,
    },
  },
  {
    id: 's-variantami',
    data: {
      title: 'Váza',
      status: 'made_to_order' as const,
      stock: 0,
      leadTime: '2 týdny',
      variants: [
        { label: 'Malá', price: 400, stock: 2 },
        { label: 'Velká', price: 550, stock: 0 },
        { label: 'Střední', price: 450, stock: 0 },
      ],
    },
  },
];

test('rejects empty and oversized carts', () => {
  const empty = resolveOrderItems(products, []);
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.equal(empty.error, 'Košík je prázdný.');

  const tooMany = resolveOrderItems(
    products,
    Array.from({ length: 31 }, () => ({ slug: 'hrnek', qty: 1 })),
  );
  assert.equal(tooMany.ok, false);
});

test('rejects invalid quantities and unknown products', () => {
  for (const qty of [0, -1, 1.5, 21, 'abc', null]) {
    const result = resolveOrderItems(products, [{ slug: 'hrnek', qty }]);
    assert.equal(result.ok, false, `qty ${String(qty)} should fail`);
  }
  const unknown = resolveOrderItems(products, [{ slug: 'neexistuje', qty: 1 }]);
  assert.equal(unknown.ok, false);
  if (!unknown.ok) assert.match(unknown.error, /už není v nabídce/);
});

test('validates stock for products without variants', () => {
  const ok = resolveOrderItems(products, [{ slug: 'hrnek', qty: 2 }]);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.deepEqual(ok.items, [{ slug: 'hrnek', title: 'Hrnek', price: 300, qty: 2 }]);
  }

  const tooMany = resolveOrderItems(products, [{ slug: 'hrnek', qty: 3 }]);
  assert.equal(tooMany.ok, false);
  if (!tooMany.ok) assert.equal(tooMany.error, 'U položky „Hrnek“ je skladem jen 2 ks.');

  const soldOut = resolveOrderItems(products, [{ slug: 'vyprodano', qty: 1 }]);
  assert.equal(soldOut.ok, false);
  if (!soldOut.ok) assert.equal(soldOut.error, 'Položka „Vyprodaný svícen“ je vyprodaná.');

  const madeToOrder = resolveOrderItems(products, [{ slug: 'na-objednavku', qty: 5 }]);
  assert.equal(madeToOrder.ok, true);
  if (madeToOrder.ok) {
    assert.deepEqual(madeToOrder.items, [
      { slug: 'na-objednavku', title: 'Mísa na objednávku', price: 900, qty: 5 },
    ]);
  }
});

test('requires a valid variant for products with variants', () => {
  const missing = resolveOrderItems(products, [{ slug: 's-variantami', qty: 1 }]);
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.equal(missing.error, 'U položky „Váza“ vyberte prosím variantu.');

  const unknown = resolveOrderItems(products, [
    { slug: 's-variantami', variant: 'Obří', qty: 1 },
  ]);
  assert.equal(unknown.ok, false);
  if (!unknown.ok) assert.match(unknown.error, /už není v nabídce/);

  const variantOnPlain = resolveOrderItems(products, [
    { slug: 'hrnek', variant: 'Malá', qty: 1 },
  ]);
  assert.equal(variantOnPlain.ok, false);
});

test('uses variant price, stock and title', () => {
  const ok = resolveOrderItems(products, [
    { slug: 's-variantami', variant: 'Malá', qty: 2 },
    { slug: 's-variantami', variant: 'Velká', qty: 1 },
  ]);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.deepEqual(ok.items, [
      { slug: 's-variantami', variant: 'Malá', title: 'Váza – Malá', price: 400, qty: 2 },
      { slug: 's-variantami', variant: 'Velká', title: 'Váza – Velká', price: 550, qty: 1 },
    ]);
  }

  const tooMany = resolveOrderItems(products, [
    { slug: 's-variantami', variant: 'Malá', qty: 3 },
  ]);
  assert.equal(tooMany.ok, false);
  if (!tooMany.ok) assert.match(tooMany.error, /skladem jen 2 ks/);
});

test('rejects variants with zero stock when the product is not made to order', () => {
  const inStockWithEmptyVariant = [
    {
      id: 'vaza',
      data: {
        title: 'Váza',
        status: 'in_stock' as const,
        stock: 0,
        variants: [
          { label: 'Malá', price: 400, stock: 1 },
          { label: 'Velká', price: 550, stock: 0 },
        ],
      },
    },
  ];
  const result = resolveOrderItems(inStockWithEmptyVariant, [
    { slug: 'vaza', variant: 'Velká', qty: 1 },
  ]);
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, 'Varianta „Velká“ u „Váza“ je vyprodaná.');
});
