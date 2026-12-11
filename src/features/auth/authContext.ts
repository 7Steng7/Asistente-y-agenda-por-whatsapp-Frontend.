import { createContext, useContext } from 'react'
import type { Session } from './api'

export type AuthState =
  | { status: 'loading' }
  | { status: 'unavailable'; error: unknown }
  | { status: 'anonymous' }
  | { status: 'authenticated'; session: Session }

interface AuthContextValue {
  state: AuthState
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  retry: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}

/** For screens behind RequireAuth, where there is always a session. */
export function useSession(): Session {
  const { state } = useAuth()
  if (state.status !== 'authenticated') throw new Error('useSession must be used behind RequireAuth')
  return state.session
}
