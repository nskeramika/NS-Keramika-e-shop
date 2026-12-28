import type { CollectionEntry } from 'astro:content';
import { STATUS_LABELS } from '../data/site';

export type Product = CollectionEntry<'products'>;

export interface ProductVariant {
  label: string;
  price: number;
  stock: number;
}

export function sortProducts(products: Product[]): Product[] {
  return [...products].sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title));
}

export function formatPrice(value: number): string {
  return `${new Intl.NumberFormat('cs-CZ').format(value)} Kč`;
}

export function statusLabel(status: Product['data']['status']): string {
  return STATUS_LABELS[status] ?? status;
}

export function getVariants(product: Product): ProductVariant[] {
  return product.data.variants ?? [];
}

export function hasVariants(product: Product): boolean {
  return getVariants(product).length > 0;
}

export function totalVariantStock(product: Product): number {
  return getVariants(product).reduce((sum, variant) => sum + variant.stock, 0);
}

export function leadTimeText(product: Product): string {
  const value = product.data.leadTime?.trim();
  return value || 'cca 3 týdny';
}

/** Text do věty „Kus vyrábím na objednávku — …“ */
export function madeToOrderNote(product: Product): string {
  const value = product.data.leadTime?.trim();
  return value || 'obvykle do 3 týdnů';
}

export function variantAvailable(product: Product, variant: ProductVariant): boolean {
  if (product.data.status === 'sold_out') return false;
  if (variant.stock > 0) return true;
  return product.data.status === 'made_to_order';
}

export function variantStockText(product: Product, variant: ProductVariant): string {
  if (variant.stock > 0) return `Skladem ${variant.stock} ks`;
  if (product.data.status === 'made_to_order') return `Na objednávku (${leadTimeText(product)})`;
  return 'Vyprodáno';
}

export function variantBadgeText(product: Product, variant: ProductVariant): string {
  if (variant.stock > 0) return 'Skladem';
  if (product.data.status === 'made_to_order') return 'Na objednávku';
  return 'Vyprodáno';
}

export function variantBadgeClass(product: Product, variant: ProductVariant): string {
  if (variant.stock > 0) return 'badge';
  if (product.data.status === 'made_to_order') return 'badge badge-order';
  return 'badge badge-sold';
}

export function variantMaxForCart(product: Product, variant: ProductVariant): number {
  return variant.stock > 0 ? variant.stock : 0;
}

export function firstAvailableVariant(product: Product): ProductVariant | null {
  const variants = getVariants(product);
  if (!variants.length) return null;
  return variants.find((variant) => variantAvailable(product, variant)) ?? variants[0];
}

export function hasAnyAvailableVariant(product: Product): boolean {
  return getVariants(product).some((variant) => variantAvailable(product, variant));
}

export function isProductAvailable(product: Product): boolean {
  if (product.data.status === 'sold_out') return false;
  if (hasVariants(product)) return hasAnyAvailableVariant(product);
  return true;
}

export function variantPriceRange(product: Product): { min: number; max: number } | null {
  const variants = getVariants(product);
  if (!variants.length) return null;
  const prices = variants.map((variant) => variant.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

/** Cena na kartě výrobku: „od 320 Kč“ u variant, jinak běžná cena. */
export function displayPrice(product: Product): string {
  const range = variantPriceRange(product);
  if (range) {
    return range.min === range.max ? formatPrice(range.min) : `od ${formatPrice(range.min)}`;
  }
  return formatPrice(product.data.price ?? 0);
}

export function stockText(product: Product): string {
  const { status, stock } = product.data;
  const variants = getVariants(product);
  if (variants.length) {
    if (status === 'sold_out') return 'Vyprodáno';
    const total = totalVariantStock(product);
    if (total > 0) return `Skladem ${total} ks`;
    if (status === 'made_to_order') return `Na objednávku (${leadTimeText(product)})`;
    return 'Vyprodáno';
  }
  if (status === 'in_stock') {
    return stock > 0 ? `Skladem ${stock} ks` : 'Skladem';
  }
  if (status === 'made_to_order') return `Na objednávku (${leadTimeText(product)})`;
  return 'Vyprodáno';
}

export function badgeText(product: Product): string {
  const { status, stock } = product.data;
  const variants = getVariants(product);
  if (variants.length) {
    if (status === 'sold_out') return 'Vyprodáno';
    if (totalVariantStock(product) > 0) return 'Skladem';
    if (status === 'made_to_order') return 'Na objednávku';
    return 'Vyprodáno';
  }
  if (status === 'in_stock') return stock > 0 ? `Skladem ${stock} ks` : 'Skladem';
  if (status === 'made_to_order') return 'Na objednávku';
  return 'Vyprodáno';
}

export function badgeClass(product: Product): string {
  const { status } = product.data;
  if (getVariants(product).length) {
    if (status === 'sold_out') return 'badge badge-sold';
    if (totalVariantStock(product) > 0) return 'badge';
    return status === 'made_to_order' ? 'badge badge-order' : 'badge badge-sold';
  }
  if (status === 'sold_out') return 'badge badge-sold';
  if (status === 'made_to_order') return 'badge badge-order';
  return 'badge';
}

export function maxForCart(product: Product): number {
  const { status, stock } = product.data;
  if (hasVariants(product)) return 0;
  return status === 'in_stock' && stock > 0 ? stock : 0;
}
