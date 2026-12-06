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
    if (!env.BACKEND_URL) {
      return new Response('BACKEND_URL tanımlı değil.', { status: 500 })
    }

    const url = new URL(request.url)
    const target = new URL(url.pathname + url.search, env.BACKEND_URL)

    const isBodyless = request.method === 'GET' || request.method === 'HEAD'

    return fetch(target, {
      method: request.method,
      headers: request.headers,
      body: isBodyless ? undefined : request.body,
    })
  },
}
