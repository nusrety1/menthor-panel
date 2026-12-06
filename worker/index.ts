/**
 * Cloudflare Worker giriş betiği.
 *
 * `/panel/*` isteklerini backend'e proxy'ler (same-origin kalır, CORS gerekmez).
 * Diğer tüm istekler wrangler.jsonc'teki Static Assets tarafından karşılanır
 * (SPA fallback ile index.html).
 *
 * `BACKEND_URL` Cloudflare dashboard'da tanımlanır
 * (Workers -> Settings -> Variables and Secrets), ör. https://api.menthor.com.
 */
interface Env {
  BACKEND_URL: string
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    // GEÇİCİ teşhis rotası: deploy sonrası /panel/__debug çağır, kontrol et, sonra kaldır.
    // Değeri sızdırmaz; sadece değişkenin var olup olmadığını ve anahtar adlarını döner.
    if (url.pathname === '/panel/__debug') {
      return Response.json({
        hasBackendUrl: Boolean(env.BACKEND_URL),
        backendUrlLength: env.BACKEND_URL ? env.BACKEND_URL.length : 0,
        envKeys: Object.keys(env).sort(),
      })
    }

    if (!env.BACKEND_URL) {
      return new Response('BACKEND_URL tanımlı değil.', { status: 500 })
    }

    const target = new URL(url.pathname + url.search, env.BACKEND_URL)

    const isBodyless = request.method === 'GET' || request.method === 'HEAD'

    return fetch(target, {
      method: request.method,
      headers: request.headers,
      body: isBodyless ? undefined : request.body,
    })
  },
}
