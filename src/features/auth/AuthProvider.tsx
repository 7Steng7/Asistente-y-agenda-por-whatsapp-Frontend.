import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, setAccessToken, setSessionExpiredHandler } from '@/shared/api/client'
import * as api from './api'
import { AuthContext, type AuthState } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  const endSession = useCallback(() => {
    setAccessToken(null)
    // The next person to log in on this browser must not see cached data.
    queryClient.clear()
    setState({ status: 'anonymous' })
  }, [queryClient])

  const restore = useCallback(
    () =>
      api.restoreSession().then(
        (session) => setState({ status: 'authenticated', session }),
        (error: unknown) => {
          const noSession = error instanceof ApiError && error.status === 401
          setState(noSession ? { status: 'anonymous' } : { status: 'unavailable', error })
        },
      ),
    [],
  )

  useEffect(() => {
    setSessionExpiredHandler(endSession)
    void restore()
  }, [endSession, restore])

  const value = useMemo(
    () => ({
      state,
      retry: () => {
        setState({ status: 'loading' })
        void restore()
      },
      login: async (email: string, password: string) => {
        const session = await api.login(email, password)
        setAccessToken(session.access_token)
        setState({ status: 'authenticated', session })
      },
      logout: async () => {
        // If this fails the cookie is still valid, so the session is kept and the caller
        // reports it: pretending to be logged out would be unsafe on a shared computer.
        try {
          await api.logout()
        } catch (error) {
          if (!(error instanceof ApiError && error.status === 401)) throw error
        }
        endSession()
      },
    }),
    [state, restore, endSession],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
