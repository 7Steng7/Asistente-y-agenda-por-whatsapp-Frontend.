import { authRequest } from '@/shared/api/client'

export type Role = 'owner' | 'reception'

export interface Session {
  user: { id: string; name: string; email: string; role: Role }
  company: { id: string; name: string; timezone: string }
}

export const login = (email: string, password: string) =>
  authRequest<Session>('/auth/login', { method: 'POST', body: { email, password } })

/** Reads the session from the cookie. A 401 means there is none. */
export const restoreSession = () => authRequest<Session>('/auth/session')

export const logout = () => authRequest<void>('/auth/logout', { method: 'POST' })

/** Public: the person sets the password of the account they were invited to. */
export const acceptInvitation = (token: string, password: string) =>
  authRequest<{ id: string; name: string; email: string; role: Role }>(
    '/auth/invitations/accept',
    { method: 'POST', body: { token, password } },
  )
