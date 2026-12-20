import type { APIRoute } from 'astro';
import { getEnv } from '../../lib/runtime-env';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const packetaApiKey = getEnv(locals, 'PUBLIC_PACKETA_API_KEY') ?? '';
  return new Response(JSON.stringify({ packetaApiKey }), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
};
