import { Fragment } from 'react'
import { useSession } from '@/features/auth/authContext'
import { formatDay } from '@/shared/lib/dates'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { MessageBubble } from './MessageBubble'
import { useMessages } from './queries'

export function MessageHistory({ conversationId }: { conversationId: string }) {
  const { timezone } = useSession().company
  const messages = useMessages(conversationId)
  const items = messages.data?.pages.flatMap((page) => page.items).reverse() ?? []

  return (
    // The reversed outer box keeps the scroll at the newest message without any script.
    <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto bg-raised" tabIndex={0}>
      <div
        role="log"
        aria-label="Mensajes"
        className="mb-auto flex flex-col gap-3.5 px-4 py-5 lg:px-6"
      >
        {messages.isPending && <p className="text-sm text-muted">Cargando…</p>}
        {messages.isError && (
          <ErrorNotice error={messages.error} onRetry={() => void messages.refetch()} />
        )}
        {messages.hasNextPage && (
          <button
            type="button"
            onClick={() => void messages.fetchNextPage()}
            disabled={messages.isFetchingNextPage}
            className="self-center text-sm font-semibold text-accent-text"
          >
            {messages.isFetchingNextPage ? 'Cargando…' : 'Ver mensajes anteriores'}
          </button>
        )}
        {items.map((message, index) => {
          const day = formatDay(message.created_at, timezone)
          const previous = items[index - 1]
          const startsDay = !previous || formatDay(previous.created_at, timezone) !== day
          return (
            <Fragment key={message.id}>
              {startsDay && (
                <p className="self-center rounded-full bg-surface px-2.5 py-1 text-xs text-muted">
                  {day}
                </p>
              )}
              <MessageBubble message={message} timeZone={timezone} />
            </Fragment>
          )
        })}
      </div>
    </div>
  )
}
