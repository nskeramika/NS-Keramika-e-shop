export interface OrderableVariant {
  label: string;
  price: number;
  stock: number;
}

export interface OrderableProduct {
  id: string;
  data: {
    title: string;
    price?: number;
    status: 'in_stock' | 'made_to_order' | 'sold_out';
    stock: number;
    variants?: OrderableVariant[];
    leadTime?: string;
  };
}

export interface OrderItemInput {
  slug?: unknown;
  variant?: unknown;
  qty?: unknown;
}

export interface ResolvedOrderItem {
  slug: string;
  variant?: string;
  title: string;
  price: number;
  qty: number;
}

export type ResolveOrderItemsResult =
  | { ok: true; items: ResolvedOrderItem[] }
  | { ok: false; error: string };

function sanitizeText(value: unknown, max = 200): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/**
 * Ověří položky košíku proti aktuálnímu katalogu (ceny, varianty, sklad).
 * Zdroj pravdy pro cenu i dostupnost je server – košík v prohlížeči se nedá věřit.
 */
export function resolveOrderItems(
  products: OrderableProduct[],
  rawItems: unknown[],
): ResolveOrderItemsResult {
  if (!rawItems.length) return { ok: false, error: 'Košík je prázdný.' };
  if (rawItems.length > 30) return { ok: false, error: 'Příliš mnoho položek v objednávce.' };

  const productMap = new Map(products.map((product) => [product.id, product]));
  const items: ResolvedOrderItem[] = [];

  for (const raw of rawItems) {
    const entry = (raw ?? {}) as OrderItemInput;
    const slug = sanitizeText(entry.slug, 120);
    const variantLabel = sanitizeText(entry.variant, 120);
    const qtyNumber = Number(entry.qty);
    if (!slug || !Number.isInteger(qtyNumber) || qtyNumber < 1 || qtyNumber > 20) {
      return { ok: false, error: 'Neplatné množství v košíku.' };
    }

    const product = productMap.get(slug);
    if (!product) {
      return {
        ok: false,
        error: 'Některá položka už není v nabídce. Obnovte prosím stránku košíku.',
      };
    }
    if (product.data.status === 'sold_out') {
      return { ok: false, error: `Položka „${product.data.title}“ je vyprodaná.` };
    }

    const variants = product.data.variants ?? [];
    if (variants.length) {
      if (!variantLabel) {
        return {
          ok: false,
          error: `U položky „${product.data.title}“ vyberte prosím variantu.`,
        };
      }
      const variant = variants.find((item) => item.label === variantLabel);
      if (!variant) {
        return {
          ok: false,
          error: `Vybraná varianta u „${product.data.title}“ už není v nabídce.`,
        };
      }
      const variantInStock = variant.stock > 0;
      if (!variantInStock && product.data.status !== 'made_to_order') {
        return {
          ok: false,
          error: `Varianta „${variant.label}“ u „${product.data.title}“ je vyprodaná.`,
        };
      }
      if (variantInStock && qtyNumber > variant.stock) {
        return {
          ok: false,
          error: `U varianty „${variant.label}“ je skladem jen ${variant.stock} ks.`,
        };
      }
      items.push({
        slug: product.id,
        variant: variant.label,
        title: `${product.data.title} – ${variant.label}`,
        price: variant.price,
        qty: qtyNumber,
      });
      continue;
    }

    if (variantLabel) {
      return { ok: false, error: 'Neplatná varianta v objednávce.' };
    }
    if (
      product.data.status === 'in_stock' &&
      product.data.stock > 0 &&
      qtyNumber > product.data.stock
    ) {
      return {
        ok: false,
        error: `U položky „${product.data.title}“ je skladem jen ${product.data.stock} ks.`,
      };
    }
    items.push({
      slug: product.id,
      title: product.data.title,
      price: product.data.price ?? 0,
      qty: qtyNumber,
    });
  }

  return { ok: true, items };
}
