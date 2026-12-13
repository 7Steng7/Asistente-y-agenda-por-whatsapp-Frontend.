import { formatTime } from '@/shared/lib/dates'
import type { Message } from './api'

const DELIVERY = {
  pending: { mark: '◷', label: 'Enviando', className: '' },
  sent: { mark: '✓', label: 'Enviado', className: '' },
  delivered: { mark: '✓✓', label: 'Entregado', className: '' },
  read: { mark: '✓✓', label: 'Leído', className: 'text-accent-text' },
  failed: { mark: 'No se entregó', label: 'No se entregó', className: 'text-danger-text' },
}

const BUBBLES = {
  customer: 'self-start rounded-bl-sm bg-bubble-customer',
  assistant: 'self-end rounded-br-sm bg-bubble-assistant',
  human: 'self-end rounded-br-sm bg-bubble-human',
}

export function MessageBubble({ message, timeZone }: { message: Message; timeZone: string }) {
  const { author, content, delivery_status } = message
  const time = formatTime(message.created_at, timeZone)

  if (author === 'system') {
    return (
      <p className="self-center rounded-2xl bg-warn-soft px-3 py-1.5 text-center text-xs text-warn-text">
        {content} · {time}
      </p>
    )
  }

  const delivery = delivery_status && DELIVERY[delivery_status]
  return (
    <div className={`max-w-[85%] rounded-xl px-3.5 py-2.5 lg:max-w-[70%] ${BUBBLES[author]}`}>
      {/* Plain text on purpose: a customer's message is never rendered as markup. */}
      <p className="text-[15px] leading-snug wrap-anywhere whitespace-pre-wrap">{content}</p>
      <p className="mt-1.5 text-xs text-soft">
        {author === 'customer' && <span className="sr-only">Cliente · </span>}
        {author === 'assistant' && (
          <span className="mr-1.5 rounded bg-canvas px-1.5 py-0.5">Asistente</span>
        )}
        {author === 'human' && `${message.author_name ?? 'Persona'} · `}
        {message.source && `Fuente: ${message.source} · `}
        {message.unanswered && 'Sin respuesta en la base · '}
        {time}
        {delivery && (
          <>
            {' · '}
            <span
              role="img"
              aria-label={delivery.label}
              title={delivery.label}
              className={delivery.className}
            >
              {delivery.mark}
            </span>
          </>
        )}
      </p>
    </div>
  )
}
