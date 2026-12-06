const TOKEN_KEY = 'menthor.panel.token'

/** Fired when the API rejects the stored token so the UI can drop the session. */
export const UNAUTHORIZED_EVENT = 'menthor:unauthorized'

export const tokenStorage = {
  get(): string | null {
    return window.localStorage.getItem(TOKEN_KEY)
  },

  set(token: string): void {
    window.localStorage.setItem(TOKEN_KEY, token)
  },

  clear(): void {
    window.localStorage.removeItem(TOKEN_KEY)
  },
}
