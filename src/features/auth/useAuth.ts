import { createContext, useContext } from 'react'
import type { PanelUser } from '../../types/panel'

export interface LoginInput {
  email: string
  password: string
}

export interface AuthContextValue {
  user: PanelUser | null
  isAuthenticated: boolean
  /** True for a global administrator (no bound organization). */
  isSuperAdmin: boolean
  /** True while the stored token is being validated on first load. */
  isBootstrapping: boolean
  login: (input: LoginInput) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (context === null) {
    throw new Error('useAuth yalnızca <AuthProvider> içinde kullanılabilir.')
  }

  return context
}
