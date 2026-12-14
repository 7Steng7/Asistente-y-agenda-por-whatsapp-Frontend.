import { useState } from 'react'
import { Link } from 'react-router'
import { useCreateAppointment } from '@/features/appointments/queries'
import { SlotPicker } from '@/features/appointments/SlotPicker'
import { useSession } from '@/features/auth/authContext'
import { formatDate } from '@/shared/lib/dates'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import type { Conversation } from './api'
import { Composer } from './Composer'
import { CustomerProfile } from './CustomerProfile'
import { MessageHistory } from './MessageHistory'
import { useClose, useConversation, useRelease, useTakeOver } from './queries'

function readOnlyReason({ status, assigned_to }: Conversation) {
  if (status === 'closed') {
    return 'Esta conversación está cerrada. Si el cliente vuelve a escribir, empieza una nueva.'
  }
  const who =
    status === 'bot'
      ? 'El asistente está respondiendo.'
      : assigned_to
        ? `${assigned_to.name} está atendiendo.`
        : 'El cliente espera a una persona.'
  return `${who} Toma la conversación para escribir.`
}

export function ConversationView({ conversationId }: { conversationId: string }) {
  const { user, company } = useSession()
  const conversation = useConversation(conversationId)
  const takeOver = useTakeOver(conversationId)
  const release = useRelease(conversationId)
  const close = useClose(conversationId)
  const book = useCreateAppointment()
  const [booking, setBooking] = useState(false)

  const backLink = (
    <Link to="/conversaciones" className="inline-block text-sm text-accent-text lg:hidden">
      ← Conversaciones
    </Link>
  )

  if (!conversation.data) {
    return (
      <div className="flex-1 space-y-4 p-6">
        {backLink}
        {conversation.isError ? (
          <ErrorNotice error={conversation.error} onRetry={() => void conversation.refetch()} />
        ) : (
          <p className="text-sm text-muted">Cargando…</p>
        )}
      </div>
    )
  }

  const { contact, status, assigned_to, profile } = conversation.data
  const isMine = status === 'human' && assigned_to?.id === user.id
  const action = isMine ? release : takeOver

  return (
    <>
      <section aria-label="Conversación" className="flex min-w-0 flex-1 flex-col">
        <header className="space-y-2 border-b border-line bg-surface px-4 py-3 lg:px-6">
          {backLink}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h2 className="truncate text-lg font-semibold">{contact.name ?? contact.phone}</h2>
                {status === 'human' && (
                  <Badge tone="warn">
                    {assigned_to
                      ? `Atendiendo: ${isMine ? 'tú' : assigned_to.name}`
                      : 'Requiere persona'}
                  </Badge>
                )}
                {status === 'closed' && <Badge tone="neutral">Cerrada</Badge>}
              </div>
              <p className="text-xs text-muted">
                {contact.name && `${contact.phone} · `}
                Cliente desde {formatDate(profile.customer_since, company.timezone)}
              </p>
            </div>
            {status !== 'closed' && (
              // Phone: the main action takes the first row, the other two share the second.
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                <Button
                  variant="subtle"
                  className="whitespace-nowrap"
                  onClick={() => setBooking(true)}
                >
                  Agendar cita
                </Button>
                <Button
                  variant="subtle"
                  disabled={close.isPending}
                  onClick={() => {
                    if (window.confirm('¿Cerrar esta conversación?')) close.mutate()
                  }}
                >
                  Cerrar
                </Button>
                <Button
                  className="order-first col-span-2 whitespace-nowrap sm:order-none"
                  disabled={action.isPending}
                  onClick={() => action.mutate()}
                >
                  {isMine ? 'Devolver al asistente' : 'Tomar conversación'}
                </Button>
              </div>
            )}
          </div>
          {action.isError && <ErrorNotice error={action.error} />}
          {close.isError && <ErrorNotice error={close.error} />}
          {book.isSuccess && !booking && (
            <p role="status" className="text-sm text-accent-text">
              Cita agendada. El cliente no recibe aviso automático: confírmasela por el chat.
            </p>
          )}
        </header>

        {booking && (
          <div className="border-b border-line p-4 lg:px-6">
            <SlotPicker
              title={`Agendar cita para ${contact.name ?? contact.phone}`}
              submitLabel="Agendar"
              pending={book.isPending}
              error={book.error}
              onClose={() => {
                setBooking(false)
                book.reset()
              }}
              onSubmit={({ serviceId, startsAt }) =>
                book.mutate(
                  { contact_id: contact.id, service_id: serviceId, starts_at: startsAt },
                  { onSuccess: () => setBooking(false) },
                )
              }
            />
          </div>
        )}

        <MessageHistory conversationId={conversationId} />

        <footer className="border-t border-line bg-surface px-4 py-3.5 lg:px-6">
          {isMine ? (
            <Composer conversationId={conversationId} />
          ) : (
            <p className="text-sm text-muted">{readOnlyReason(conversation.data)}</p>
          )}
        </footer>
      </section>
      <CustomerProfile profile={profile} />
    </>
  )
}
