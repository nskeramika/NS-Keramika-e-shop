import type { APIRoute } from 'astro';
import { getEnv } from '../../lib/runtime-env';

export const prerender = false;

interface StripeEvent {
  id?: string;
  type?: string;
  data?: {
    object?: {
      id?: string;
      amount_total?: number;
      currency?: string;
      customer_details?: {
        email?: string;
        name?: string;
        phone?: string;
      };
      metadata?: Record<string, string>;
    };
  };
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifyStripeSignature(
  payload: string,
  header: string,
  secret: string,
): Promise<boolean> {
  const parts = header.split(',').map((part) => part.trim());
  let timestamp = '';
  const signatures: string[] = [];
  for (const part of parts) {
    const [key, value] = part.split('=');
    if (key === 't') timestamp = value ?? '';
    if (key === 'v1' && value) signatures.push(value);
  }
  if (!timestamp || !signatures.length) return false;
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(`${timestamp}.${payload}`),
  );
  const expected = toHex(signature);
  return signatures.some((sig) => safeEqual(expected, sig));
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function formatCzk(amount: number | undefined, currency: string | undefined): string {
  if (typeof amount !== 'number') return '';
  const value = amount / 100;
  return `${new Intl.NumberFormat('cs-CZ').format(value)} ${(currency ?? 'czk').toUpperCase()}`;
}

export const POST: APIRoute = async ({ request, locals }) => {
  const webhookSecret = getEnv(locals, 'STRIPE_WEBHOOK_SECRET');
  if (!webhookSecret) {
    console.error('STRIPE_WEBHOOK_SECRET is not configured');
    return json({ error: 'Webhook není nakonfigurován.' }, 500);
  }

  const signatureHeader = request.headers.get('stripe-signature');
  if (!signatureHeader) return json({ error: 'Chybí podpis Stripe.' }, 400);

  const payload = await request.text();
  if (!(await verifyStripeSignature(payload, signatureHeader, webhookSecret))) {
    return json({ error: 'Neplatný podpis Stripe.' }, 400);
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(payload) as StripeEvent;
  } catch {
    return json({ error: 'Neplatný JSON.' }, 400);
  }

  const relevant =
    event.type === 'checkout.session.completed' ||
    event.type === 'checkout.session.async_payment_succeeded';
  if (!relevant) return json({ received: true });

  const session = event.data?.object;
  const resendKey = getEnv(locals, 'RESEND_API_KEY');
  const orderEmail = getEnv(locals, 'ORDER_EMAIL');
  const orderFrom = getEnv(locals, 'ORDER_FROM') ?? 'NS keramika <onboarding@resend.dev>';

  if (!resendKey || !orderEmail || !session) {
    return json({ received: true, email: 'skipped' });
  }

  const metadata = session.metadata ?? {};
  const customer = session.customer_details ?? {};
  const orderNumber = (session.id ?? event.id ?? 'objednávka').slice(-8);
  const address = customer as {
    email?: string;
    name?: string;
    phone?: string;
    address?: {
      line1?: string;
      line2?: string;
      city?: string;
      postal_code?: string;
      country?: string;
    };
  };
  const addr = address.address;
  const addressLine = addr
    ? [addr.line1, addr.line2, [addr.postal_code, addr.city].filter(Boolean).join(' '), addr.country]
        .filter(Boolean)
        .join(', ')
    : '';

  const rows: Array<[string, string]> = [
    ['Položky', metadata.order_summary || '—'],
    ['Doprava', metadata.shipping_method || '—'],
    ['Výdejní místo', metadata.pickup_point || '—'],
    ['Zákazník', metadata.customer_name || customer.name || '—'],
    ['E-mail', customer.email || '—'],
    ['Telefon', metadata.customer_phone || customer.phone || '—'],
    ['Adresa', addressLine || '—'],
    ['Celkem', formatCzk(session.amount_total, session.currency)],
  ];

  const html = `
    <div style="font-family:Arial,sans-serif;color:#2b2420;max-width:640px;margin:0 auto">
      <h1 style="font-size:22px">Nová objednávka #${escapeHtml(orderNumber)}</h1>
      <p style="color:#74665b">Přes e-shop NS keramika přišla nová zaplacená objednávka.</p>
      <table style="width:100%;border-collapse:collapse;margin-top:16px">
        ${rows
          .map(
            ([label, value]) => `
          <tr>
            <td style="padding:8px 10px;border-bottom:1px solid #ded2c2;color:#74665b;width:150px">${escapeHtml(label)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #ded2c2">${escapeHtml(value)}</td>
          </tr>`,
          )
          .join('')}
      </table>
      <p style="margin-top:20px;font-size:13px;color:#74665b">
        Platební ID: ${escapeHtml(session.id ?? '')}<br />
        Detaily naleznete také ve Stripe Dashboardu v sekci Payments.
      </p>
    </div>`;

  try {
    const resendApiBase = getEnv(locals, 'RESEND_API_BASE') ?? 'https://api.resend.com';
    const response = await fetch(`${resendApiBase.replace(/\/$/, '')}/emails`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${resendKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from: orderFrom,
        to: [orderEmail],
        subject: `Nová objednávka #${orderNumber} – NS keramika`,
        html,
      }),
    });
    if (!response.ok) {
      console.error('Resend error:', response.status, await response.text());
      return json({ received: true, email: 'failed' });
    }
  } catch (error) {
    console.error('Resend request failed:', error);
    return json({ received: true, email: 'failed' });
  }

  return json({ received: true, email: 'sent' });
};
