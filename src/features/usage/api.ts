import { request } from '@/shared/api/client'

export interface UsageMonth {
  /** "YYYY-MM" in the time zone of the business. */
  month: string
  cost_usd: number
  budget_usd: number
  percent: number
  /** `exhausted`: the assistant hands every conversation to a person (ADR 0024). */
  status: 'ok' | 'warning' | 'exhausted'
  replies: number
  claude_input_tokens: number
  claude_output_tokens: number
  embedding_tokens: number
}

export interface Usage {
  current: UsageMonth
  /** Newest first, up to 12 months. */
  history: UsageMonth[]
}

export const getUsage = (signal: AbortSignal) => request<Usage>('/usage', { signal })
