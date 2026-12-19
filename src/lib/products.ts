import type { CollectionEntry } from 'astro:content';
import { STATUS_LABELS } from '../data/site';

export type Product = CollectionEntry<'products'>;

export function sortProducts(products: Product[]): Product[] {
  return [...products].sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title));
}

export function formatPrice(value: number): string {
  return `${new Intl.NumberFormat('cs-CZ').format(value)} Kč`;
}

export function statusLabel(status: Product['data']['status']): string {
  return STATUS_LABELS[status] ?? status;
}

export function stockText(product: Product): string {
  const { status, stock } = product.data;
  if (status === 'in_stock') {
    return stock > 0 ? `Skladem ${stock} ks` : 'Skladem';
  }
  if (status === 'made_to_order') return 'Na objednávku (cca 3 týdny)';
  return 'Vyprodáno';
}

export function badgeText(product: Product): string {
  const { status, stock } = product.data;
  if (status === 'in_stock') return stock > 0 ? `Skladem ${stock} ks` : 'Skladem';
  if (status === 'made_to_order') return 'Na objednávku';
  return 'Vyprodáno';
}

export function badgeClass(product: Product): string {
  const { status } = product.data;
  if (status === 'sold_out') return 'badge badge-sold';
  if (status === 'made_to_order') return 'badge badge-order';
  return 'badge';
}

export function maxForCart(product: Product): number {
  const { status, stock } = product.data;
  return status === 'in_stock' && stock > 0 ? stock : 0;
}
