import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { tokenStorage, UNAUTHORIZED_EVENT } from '../../lib/storage'
import { loginRequest, logoutRequest, meRequest } from './auth.api'
import { AuthContext, type AuthContextValue, type LoginInput } from './useAuth'

export const ME_QUERY_KEY = ['panel', 'me'] as const

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [token, setToken] = useState<string | null>(() => tokenStorage.get())

  useEffect(() => {
    const handleUnauthorized = () => setToken(null)

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)

    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [])

  const meQuery = useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: meRequest,
    enabled: Boolean(token),
    retry: false,
    staleTime: 5 * 60 * 1000,
  })

  const login = useCallback(
    async (input: LoginInput) => {
      const payload = await loginRequest(input)

      tokenStorage.set(payload.token)
      setToken(payload.token)
      queryClient.setQueryData(ME_QUERY_KEY, payload.user)
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    try {
      await logoutRequest()
    } catch {
      // The local session is dropped regardless of the server outcome.
    }

    tokenStorage.clear()
    setToken(null)
    queryClient.clear()
  }, [queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: token ? (meQuery.data ?? null) : null,
      isAuthenticated: Boolean(token) && meQuery.data !== undefined,
      isSuperAdmin: Boolean(token) && (meQuery.data?.is_super_admin ?? false),
      isBootstrapping: Boolean(token) && meQuery.isPending,
      login,
      logout,
    }),
    [token, meQuery.data, meQuery.isPending, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
