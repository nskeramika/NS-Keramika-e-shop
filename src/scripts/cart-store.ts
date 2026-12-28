export interface CartItem {
  slug: string;
  /** Vybraná varianta (velikost/barva); prázdné = produkt bez variant. */
  variant?: string;
  title: string;
  price: number;
  image: string;
  alt?: string;
  qty: number;
  /** 0 = bez limitu (na objednávku), jinak max. počet kusů */
  max?: number;
}

const STORAGE_KEY = 'ns-keramika-cart-v1';
export const CART_EVENT = 'cart:change';

/** Unikátní klíč řádku košíku – stejný produkt v různých variantách jsou samostatné řádky. */
export function itemKey(item: Pick<CartItem, 'slug' | 'variant'>): string {
  return item.variant ? `${item.slug}::${item.variant}` : item.slug;
}

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function readCart(): CartItem[] {
  if (!hasStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((i): i is CartItem => {
        if (!i || typeof i !== 'object') return false;
        const x = i as Partial<CartItem>;
        return (
          typeof x.slug === 'string' &&
          typeof x.title === 'string' &&
          typeof x.price === 'number' &&
          typeof x.qty === 'number' &&
          x.qty > 0
        );
      })
      .map((i) => ({
        ...i,
        variant: typeof i.variant === 'string' && i.variant ? i.variant : undefined,
        image: typeof i.image === 'string' ? i.image : '',
        qty: Math.max(1, Math.floor(i.qty)),
        max: typeof i.max === 'number' ? i.max : 0,
      }));
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]): void {
  if (!hasStorage()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CART_EVENT));
}

export function addItem(item: Omit<CartItem, 'qty'>, qty = 1, toast?: (msg: string) => void): number {
  const cart = readCart();
  const key = itemKey(item);
  const existing = cart.find((i) => itemKey(i) === key);
  const max = item.max && item.max > 0 ? item.max : 0;
  const wanted = existing ? existing.qty + qty : qty;
  const finalQty = max ? Math.min(wanted, max) : wanted;

  if (existing) {
    existing.qty = finalQty;
    existing.price = item.price;
    existing.title = item.title;
    existing.image = item.image;
    existing.alt = item.alt;
    existing.max = max;
    existing.variant = item.variant || undefined;
  } else {
    cart.push({ ...item, variant: item.variant || undefined, qty: finalQty, max });
  }

  writeCart(cart);

  if (max && wanted > max && toast) {
    toast(`Od tohoto kusu je skladem maximálně ${max} ks.`);
  }
  return finalQty;
}

export function updateQty(key: string, qty: number): void {
  const cart = readCart();
  const item = cart.find((i) => itemKey(i) === key);
  if (!item) return;
  const next = Math.max(1, Math.floor(qty));
  item.qty = item.max && item.max > 0 ? Math.min(next, item.max) : next;
  writeCart(cart);
}

export function removeItem(key: string): void {
  writeCart(readCart().filter((i) => itemKey(i) !== key));
}

export function clearCart(): void {
  writeCart([]);
}

export function cartCount(): number {
  return readCart().reduce((sum, i) => sum + i.qty, 0);
}

export function formatPrice(value: number): string {
  return `${new Intl.NumberFormat('cs-CZ').format(value)} Kč`;
}
