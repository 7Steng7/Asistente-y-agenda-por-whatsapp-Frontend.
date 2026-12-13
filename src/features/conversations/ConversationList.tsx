import { useEffect, useState } from 'react'
import { NavLink } from 'react-router'
import { useSession } from '@/features/auth/authContext'
import { formatListTime } from '@/shared/lib/dates'
import { useSocketStatus } from '@/shared/realtime/socketStatus'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { inputClass } from '@/shared/ui/TextField'
import type { ConversationStatus } from './api'
import { useConversationCounts, useConversations } from './queries'
import { StatusBadge } from './StatusBadge'

const FILTERS: { label: string; status?: ConversationStatus }[] = [
  { label: 'Todas' },
  { label: 'Requieren persona', status: 'human' },
  { label: 'Asistente', status: 'bot' },
  { label: 'Cerradas', status: 'closed' },
]

const SOCKET_LABELS = {
  connecting: { text: 'Conectando…', className: 'text-muted' },
  live: { text: 'En vivo', className: 'text-accent-text' },
  offline: { text: 'Reconectando…', className: 'text-warn-text' },
  // The server refused this panel's address: a setup problem, not a network one.
  refused: { text: 'Sin tiempo real: recarga la página', className: 'text-danger-text' },
}

function useDebounced(value: string, delayMs = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}

export function ConversationList() {
  const { company } = useSession()
  const [status, setStatus] = useState<ConversationStatus>()
  const [search, setSearch] = useState('')
  const q = useDebounced(search.trim())
  const conversations = useConversations({ status, q: q || undefined })
  const counts = useConversationCounts()
  const socket = SOCKET_LABELS[useSocketStatus()]
  const items = conversations.data?.pages.flatMap((page) => page.items) ?? []

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-3 border-b border-line p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Conversaciones</h1>
          <span role="status" className={`text-xs font-semibold ${socket.className}`}>
            <span aria-hidden="true">● </span>
            {socket.text}
          </span>
        </div>
        <input
          type="search"
          aria-label="Buscar por nombre o teléfono"
          placeholder="Buscar por nombre o teléfono"
          className={inputClass}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-1.5">
          {FILTERS.map((filter) => {
            const selected = filter.status === status
            const isHuman = filter.status === 'human'
            const colors = selected
              ? 'bg-ink text-canvas'
              : isHuman
                ? 'bg-warn-soft text-warn-text'
                : 'bg-raised text-soft'
            return (
              <button
                key={filter.label}
                type="button"
                aria-pressed={selected}
                onClick={() => setStatus(filter.status)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${colors}`}
              >
                {filter.label}
                {isHuman && counts.data && ` · ${counts.data.human}`}
              </button>
            )
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {conversations.isPending && <p className="p-4 text-sm text-muted">Cargando…</p>}
        {conversations.isError && (
          <div className="p-4">
            <ErrorNotice error={conversations.error} onRetry={() => void conversations.refetch()} />
          </div>
        )}
        {conversations.isSuccess && items.length === 0 && (
          <p className="p-4 text-sm text-muted">
            {q || status
              ? 'Ninguna conversación coincide con la búsqueda.'
              : 'Aún no hay conversaciones. Aparecerán aquí cuando un cliente escriba.'}
          </p>
        )}
        <ul aria-label="Lista de conversaciones">
          {items.map((conversation) => (
            <li key={conversation.id} className="border-b border-line">
              <NavLink
                to={`/conversaciones/${conversation.id}`}
                className={({ isActive }) =>
                  `block px-4 py-3.5 -outline-offset-2 ${isActive ? 'bg-accent-soft' : 'hover:bg-raised'}`
                }
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold">
                    {conversation.contact.name ?? conversation.contact.phone}
                  </span>
                  <time
                    dateTime={conversation.last_message.created_at}
                    className="shrink-0 text-xs text-muted"
                  >
                    {formatListTime(conversation.last_message.created_at, company.timezone)}
                  </time>
                </span>
                <span className="my-1 line-clamp-2 text-[13px] leading-snug text-soft">
                  {conversation.last_message.content}
                </span>
                <StatusBadge conversation={conversation} />
              </NavLink>
            </li>
          ))}
        </ul>
        {conversations.hasNextPage && (
          <button
            type="button"
            onClick={() => void conversations.fetchNextPage()}
            disabled={conversations.isFetchingNextPage}
            className="w-full p-4 text-sm font-semibold text-accent-text"
          >
            {conversations.isFetchingNextPage ? 'Cargando…' : 'Cargar más'}
          </button>
        )}
      </div>
    </div>
  )
}
