import type { Role } from '@/features/auth/api'
import { request } from '@/shared/api/client'

export interface Member {
  id: string
  name: string
  email: string
  role: Role
  is_active: boolean
}

export interface Invitation {
  id: string
  email: string
  name: string
  role: Role
  invited_by_name: string
  created_at: string
  expires_at: string
}

export interface Team {
  members: Member[]
  invitations: Invitation[]
}

export const getTeam = (signal: AbortSignal) => request<Team>('/team', { signal })

/** The link carries the token: the API returns it only this once. */
export const invite = (input: { email: string; name: string; role: Role }) =>
  request<{ invitation: Invitation; link: string }>('/team/invitations', {
    method: 'POST',
    body: input,
  })

export const revokeInvitation = (id: string) =>
  request<void>(`/team/invitations/${encodeURIComponent(id)}`, { method: 'DELETE' })

export const updateMember = ({ id, ...patch }: { id: string; role?: Role; is_active?: boolean }) =>
  request<Member>(`/team/members/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch })
