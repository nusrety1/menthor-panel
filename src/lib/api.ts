import axios, { type AxiosInstance } from 'axios'
import { API_BASE_URL } from './env'
import { tokenStorage, UNAUTHORIZED_EVENT } from './storage'

export const http: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: 'application/json' },
})

http.interceptors.request.use((config) => {
  const token = tokenStorage.get()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      tokenStorage.clear()
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }

    return Promise.reject(error)
  },
)

export interface NormalizedApiError {
  message: string
  fieldErrors: Record<string, string[]>
}

/** HTTP status of an axios error, or `null` when it is not an API response. */
export function getErrorStatus(error: unknown): number | null {
  return axios.isAxiosError(error) ? (error.response?.status ?? null) : null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value.filter((item): item is string => typeof item === 'string')
}

/**
 * Flattens both error contracts the API produces into a single shape.
 *
 * - Service/framework errors: `{ message, errors }`
 * - FormRequest errors:       `{ data: { success, message, errors } }`
 */
export function normalizeApiError(error: unknown): NormalizedApiError {
  const fallback: NormalizedApiError = {
    message: 'Beklenmeyen bir hata oluştu.',
    fieldErrors: {},
  }

  if (!axios.isAxiosError(error)) {
    return fallback
  }

  if (!error.response) {
    return {
      message: 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edin.',
      fieldErrors: {},
    }
  }

  const body: unknown = error.response.data

  if (!isRecord(body)) {
    return fallback
  }

  const nested = isRecord(body.data) ? body.data : undefined
  const rawErrors = nested?.errors ?? body.errors
  const rawMessage = nested?.message ?? body.message

  const fieldErrors: Record<string, string[]> = {}

  if (isRecord(rawErrors)) {
    for (const [field, value] of Object.entries(rawErrors)) {
      const messages = toStringArray(value)

      if (messages.length > 0) {
        fieldErrors[field] = messages
      }
    }
  }

  return {
    message: typeof rawMessage === 'string' ? rawMessage : fallback.message,
    fieldErrors,
  }
}
