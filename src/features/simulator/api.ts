import type { Message } from '@/features/conversations/api'
import { request } from '@/shared/api/client'

/** What the assistant did for one reply. Only the simulator shows it. */
export interface Trace {
  kind?: 'handoff' | 'privacy_notice'
  model?: string
  steps?: number
  tools?: { name: string; input: Record<string, unknown> }[]
  handoff?: string | null
  sources?: { entry_id: string; title: string }[]
  input_tokens?: number
  output_tokens?: number
  cache_read_tokens?: number
  embedding_tokens?: number
  cost_usd?: number
}

export interface SimulatorMessage {
  id: string
  author: Message['author']
  content: string
  created_at: string
  delivery_status: Message['delivery_status']
  trace: Trace | null
}

export interface SimulatorConversation {
  conversation_id: string | null
  status: 'bot' | 'human' | 'closed' | null
  /** Oldest first. */
  messages: SimulatorMessage[]
}

export const getSimulatorConversation = (signal: AbortSignal) =>
  request<SimulatorConversation>('/simulator/conversation', { signal })

/** As if a customer had written on WhatsApp; the assistant replies in the background. */
export const sendSimulatorMessage = (content: string) =>
  request<{ conversation_id: string }>('/simulator/messages', {
    method: 'POST',
    body: { content },
  })

export const resetSimulator = () => request<void>('/simulator/reset', { method: 'POST' })
