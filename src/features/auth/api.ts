import { authRequest, refreshSession } from '@/shared/api/client'

export type Role = 'owner' | 'reception'

export interface Session {
  access_token: string
  user: { id: string; name: string; email: string; role: Role }
  company: { id: string; name: string; timezone: string }
}

export const login = (email: string, password: string) =>
  authRequest<Session>('/auth/login', { method: 'POST', body: { email, password } })

export const restoreSession = () => refreshSession<Session>()

export const logout = () => authRequest<void>('/auth/logout', { method: 'POST' })
