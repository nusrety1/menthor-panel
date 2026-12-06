const FALLBACK_BASE_URL = 'http://localhost:8000'

/**
 * Backend base URL. Panel rotaları `/panel/*` altında ( `/api` öneki yok).
 *
 * `VITE_API_BASE_URL` tanımlıysa (boş olsa dahi) o değer kullanılır. Boş değer
 * "same-origin" demektir; istekler Vite dev proxy'si üzerinden yerel backend'e
 * gider. Hiç tanımlı değilse doğrudan yerel backend'e düşülür.
 */
const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL

export const API_BASE_URL = (configuredBaseUrl ?? FALLBACK_BASE_URL).replace(/\/+$/, '')
