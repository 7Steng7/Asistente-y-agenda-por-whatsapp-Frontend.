import { request, type Page } from '@/shared/api/client'

export interface KnowledgeEntry {
  id: string
  title: string
  content: string
  /** `pending` while the worker splits and indexes it. */
  status: 'pending' | 'ready' | 'failed'
  chunk_count: number
  /** Name of the person who added it. */
  created_by: string
  created_at: string
}

export const listEntries = (cursor: string | undefined, signal: AbortSignal) =>
  request<Page<KnowledgeEntry>>('/knowledge', { query: { cursor }, signal })

export const createEntry = (entry: { title: string; content: string }) =>
  request<KnowledgeEntry>('/knowledge', { method: 'POST', body: entry })

export const deleteEntry = (id: string) =>
  request<void>(`/knowledge/${encodeURIComponent(id)}`, { method: 'DELETE' })
