/**
 * Cloudflare Worker entry for BitCraftMaterialsCalculator (BMC)
 * - Proxies /api/bitjita/* -> https://bitjita.com/api/* to avoid browser CORS errors
 * - Serves static Vite bundle + /i18n/*.json from env.ASSETS (configured in wrangler.jsonc)
 */

interface WorkerEnv {
  ASSETS: {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  };
}

const BITJITA_ORIGIN = 'https://bitjita.com';
const API_PREFIX = '/api/bitjita';

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === API_PREFIX || url.pathname.startsWith(`${API_PREFIX}/`)) {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': url.origin,
            'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Accept',
          },
        });
      }

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response(JSON.stringify({ error: 'Method not allowed' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const upstreamPath = `/api${url.pathname.slice(API_PREFIX.length)}`;
      const upstreamUrl = `${BITJITA_ORIGIN}${upstreamPath}${url.search}`;

      const upstreamRes = await fetch(upstreamUrl, {
        method: request.method,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'BitCraftMaterialsCalculator/1.0',
        },
      });

      const headers = new Headers(upstreamRes.headers);
      headers.set('Cache-Control', 'no-store');
      headers.delete('set-cookie');

      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        statusText: upstreamRes.statusText,
        headers,
      });
    }

    return env.ASSETS.fetch(request);
  },
};
