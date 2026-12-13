import { request, type Page } from '@/shared/api/client'

export type ConversationStatus = 'bot' | 'human' | 'closed'

export interface Conversation {
  id: string
  /** The API sends the phone already masked. */
  contact: { id: string; name: string | null; phone: string }
  status: ConversationStatus
  /** Who took it. `human` with nobody assigned means a person is needed. */
  assigned_to: { id: string; name: string } | null
  outcome: 'appointment_created' | 'appointment_cancelled' | null
  last_message: { content: string; created_at: string }
}

export interface ConversationDetail extends Conversation {
  profile: {
    customer_since: string
    next_appointment: { service: string; starts_at: string } | null
    conversation_count: number
    attended_appointment_count: number
    data_consent_at: string | null
    retention_days: number
  }
}

export interface Message {
  id: string
  author: 'customer' | 'assistant' | 'human' | 'system'
  author_name: string | null
  content: string
  created_at: string
  /** Part of the knowledge base the assistant answered from. */
  source: string | null
  /** The assistant found no answer in the knowledge base. */
  unanswered: boolean
  /** `pending` until the worker hands the message to WhatsApp. */
  delivery_status: 'pending' | 'sent' | 'delivered' | 'read' | 'failed' | null
}

export interface ConversationFilters {
  status?: ConversationStatus
  q?: string
}

export const listConversations = (
  { status, q }: ConversationFilters,
  cursor: string | undefined,
  signal: AbortSignal,
) => request<Page<Conversation>>('/conversations', { query: { status, q, cursor }, signal })

export const getConversationCounts = (signal: AbortSignal) =>
  request<{ human: number }>('/conversations/counts', { signal })

const path = (id: string) => `/conversations/${encodeURIComponent(id)}`

export const getConversation = (id: string, signal: AbortSignal) =>
  request<ConversationDetail>(path(id), { signal })

/** Newest first. */
export const listMessages = (id: string, cursor: string | undefined, signal: AbortSignal) =>
  request<Page<Message>>(`${path(id)}/messages`, { query: { cursor }, signal })

export const sendMessage = (id: string, content: string) =>
  request<Message>(`${path(id)}/messages`, { method: 'POST', body: { content } })

export const takeOverConversation = (id: string) =>
  request<void>(`${path(id)}/takeover`, { method: 'POST' })

export const releaseConversation = (id: string) =>
  request<void>(`${path(id)}/release`, { method: 'POST' })

export const closeConversation = (id: string) =>
  request<void>(`${path(id)}/close`, { method: 'POST' })
