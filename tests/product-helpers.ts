import type { Product } from '../src/lib/products';

export interface FakeProductInput {
  id?: string;
  title?: string;
  price?: number | undefined;
  status?: 'in_stock' | 'made_to_order' | 'sold_out';
  stock?: number;
  leadTime?: string;
  variants?: Array<{ label: string; price: number; stock: number }>;
}

export function fakeProduct(input: FakeProductInput = {}): Product {
  const data: Record<string, unknown> = {
    title: input.title ?? 'Testovací hrnek',
    description: 'Popis',
    category: 'ostatni',
    status: input.status ?? 'in_stock',
    stock: input.stock ?? 0,
    featured: false,
    order: 100,
    published: true,
    image: { src: '/test.jpg', width: 100, height: 100, format: 'jpg' },
  };
  if (input.price !== undefined) data.price = input.price;
  if (input.leadTime !== undefined) data.leadTime = input.leadTime;
  if (input.variants !== undefined) data.variants = input.variants;

  return { id: input.id ?? 'test-hrnek', data } as unknown as Product;
}
