import type { APIRoute } from 'astro';
import { getEnv } from '../../lib/runtime-env';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const packetaApiKey = getEnv(locals, 'PUBLIC_PACKETA_API_KEY') ?? '';
  const emailConfigured = Boolean(
    getEnv(locals, 'RESEND_API_KEY') &&
      getEnv(locals, 'ORDER_EMAIL') &&
      getEnv(locals, 'STRIPE_WEBHOOK_SECRET'),
  );
  return new Response(
    JSON.stringify({
      packetaApiKey,
      emailConfigured,
      hasResendKey: Boolean(getEnv(locals, 'RESEND_API_KEY')),
      hasOrderEmail: Boolean(getEnv(locals, 'ORDER_EMAIL')),
      hasWebhookSecret: Boolean(getEnv(locals, 'STRIPE_WEBHOOK_SECRET')),
    }),
    {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      },
    },
  );
};
