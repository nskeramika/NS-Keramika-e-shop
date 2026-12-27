import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import type { ShippingId } from '../../lib/shipping';
import { getShippingOptions } from '../../lib/shipping';
import { getEnv } from '../../lib/runtime-env';

export const prerender = false;

interface CheckoutItemInput {
  slug?: unknown;
  qty?: unknown;
}

interface CheckoutBody {
  items?: unknown;
  shipping?: unknown;
  pickupPoint?: unknown;
  customer?: unknown;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function truncate(value: string, max = 450): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function sanitizeText(value: unknown, max = 200): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export const POST: APIRoute = async ({ request, locals }) => {
  const stripeKey = getEnv(locals, 'STRIPE_SECRET_KEY');
  if (!stripeKey) {
    console.error('STRIPE_SECRET_KEY is not configured');
    return json({ error: 'Platbu teď nelze připravit. Zkuste to prosím později.' }, 500);
  }

  let body: CheckoutBody;
  try {
    body = (await request.json()) as CheckoutBody;
  } catch {
    return json({ error: 'Neplatný požadavek.' }, 400);
  }

  const rawItems = Array.isArray(body.items) ? (body.items as CheckoutItemInput[]) : [];
  if (!rawItems.length) return json({ error: 'Košík je prázdný.' }, 400);
  if (rawItems.length > 30) return json({ error: 'Příliš mnoho položek v objednávce.' }, 400);

  const shippingId: ShippingId = body.shipping === 'address' ? 'address' : 'pickup';
  const shippingOptions = await getShippingOptions();
  const shipping = shippingOptions.find((option) => option.id === shippingId);
  if (!shipping) return json({ error: 'Neplatný způsob dopravy.' }, 400);

  const products = await getCollection('products', ({ data }) => data.published);
  const productMap = new Map(products.map((product) => [product.id, product]));

  const validatedItems: Array<{ slug: string; title: string; price: number; qty: number }> = [];
  const summaryLines: string[] = [];

  for (const raw of rawItems) {
    const slug = sanitizeText(raw.slug, 120);
    const qtyNumber = Number(raw.qty);
    if (!slug || !Number.isInteger(qtyNumber) || qtyNumber < 1 || qtyNumber > 20) {
      return json({ error: 'Neplatné množství v košíku.' }, 400);
    }

    const product = productMap.get(slug);
    if (!product) {
      return json({ error: 'Některá položka už není v nabídce. Obnovte prosím stránku košíku.' }, 400);
    }
    if (product.data.status === 'sold_out') {
      return json({ error: `Položka „${product.data.title}“ je vyprodaná.` }, 400);
    }
    if (
      product.data.status === 'in_stock' &&
      product.data.stock > 0 &&
      qtyNumber > product.data.stock
    ) {
      return json(
        { error: `U položky „${product.data.title}“ je skladem jen ${product.data.stock} ks.` },
        400,
      );
    }

    validatedItems.push({
      slug: product.id,
      title: product.data.title,
      price: product.data.price,
      qty: qtyNumber,
    });
    summaryLines.push(`${product.data.title} × ${qtyNumber}`);
  }

  const pickupName = sanitizeText((body.pickupPoint as { name?: unknown } | undefined)?.name, 180);
  const pickupAddress = sanitizeText((body.pickupPoint as { address?: unknown } | undefined)?.address, 220);
  const pickupId = sanitizeText((body.pickupPoint as { id?: unknown } | undefined)?.id, 60);
  const customerName = sanitizeText((body.customer as { name?: unknown } | undefined)?.name, 120);
  const customerPhone = sanitizeText((body.customer as { phone?: unknown } | undefined)?.phone, 40);

  if (shippingId === 'pickup') {
    if (!pickupName) return json({ error: 'Vyberte prosím výdejní místo Zásilkovny.' }, 400);
    if (customerName.length < 2) return json({ error: 'Vyplňte prosím jméno a příjmení.' }, 400);
    if (customerPhone.length < 6) return json({ error: 'Vyplňte prosím telefonní číslo.' }, 400);
  }

  const origin = getEnv(locals, 'PUBLIC_SITE_URL') ?? new URL(request.url).origin;
  const params = new URLSearchParams();

  params.set('mode', 'payment');
  params.set('locale', 'cs');
  // Ceny jsou v Kč; nechceme automatickou konverzi do jiné měny.
  params.set('adaptive_pricing[enabled]', 'false');
  params.set('success_url', `${origin}/objednavka/dekujeme?session_id={CHECKOUT_SESSION_ID}`);
  params.set('cancel_url', `${origin}/objednavka/zruseno`);
  params.set('phone_number_collection[enabled]', shippingId === 'address' ? 'true' : 'false');
  params.set('billing_address_collection', 'auto');

  if (shippingId === 'address') {
    params.set('shipping_address_collection[allowed_countries][0]', 'CZ');
  }

  validatedItems.forEach((item, index) => {
    params.set(`line_items[${index}][price_data][currency]`, 'czk');
    params.set(`line_items[${index}][price_data][product_data][name]`, item.title);
    params.set(`line_items[${index}][price_data][unit_amount]`, String(item.price * 100));
    params.set(`line_items[${index}][quantity]`, String(item.qty));
  });

  const shippingIndex = validatedItems.length;
  params.set(`line_items[${shippingIndex}][price_data][currency]`, 'czk');
  params.set(
    `line_items[${shippingIndex}][price_data][product_data][name]`,
    `Doprava – ${shipping.label}`,
  );
  params.set(`line_items[${shippingIndex}][price_data][unit_amount]`, String(shipping.price * 100));
  params.set(`line_items[${shippingIndex}][quantity]`, '1');

  const metadata: Record<string, string> = {
    shipping_method: shipping.label,
    order_summary: truncate(summaryLines.join(', ')),
  };
  if (shippingId === 'pickup') {
    metadata.pickup_point = truncate(
      [pickupName, pickupAddress].filter(Boolean).join(', '),
    );
    metadata.pickup_point_id = pickupId;
    metadata.customer_name = customerName;
    metadata.customer_phone = customerPhone;
  }

  for (const [key, value] of Object.entries(metadata)) {
    if (!value) continue;
    params.set(`metadata[${key}]`, value);
    params.set(`payment_intent_data[metadata][${key}]`, value);
  }
  params.set('payment_intent_data[description]', 'NS keramika – objednávka');

  try {
    const stripeApiBase = getEnv(locals, 'STRIPE_API_BASE') ?? 'https://api.stripe.com';
    const stripeResponse = await fetch(`${stripeApiBase.replace(/\/$/, '')}/v1/checkout/sessions`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${stripeKey}`,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const data = (await stripeResponse.json()) as {
      url?: string;
      error?: { message?: string };
    };

    if (!stripeResponse.ok || !data.url) {
      console.error('Stripe checkout session error:', data.error?.message ?? stripeResponse.status);
      return json({ error: 'Platbu se nepodařilo připravit. Zkuste to prosím znovu.' }, 502);
    }

    return json({ url: data.url });
  } catch (error) {
    console.error('Stripe request failed:', error);
    return json({ error: 'Platbu se nepodařilo připravit. Zkuste to prosím znovu.' }, 502);
  }
};
