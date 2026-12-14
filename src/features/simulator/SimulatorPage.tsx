import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useSession } from '@/features/auth/authContext'
import { ApiError } from '@/shared/api/client'
import { formatTime } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { Card, Page, PageHeader } from '@/shared/ui/Page'
import { inputClass } from '@/shared/ui/TextField'
import * as api from './api'

const simulatorKey = ['simulator'] as const

/** The reply is written by the worker, so the chat is read again until it arrives. */
const WAITING_POLL_MS = 1500

const SUGGESTIONS = [
  '¿Cuánto cuesta una limpieza?',
  'Quiero una cita el jueves en la mañana',
  'Necesito mover mi cita',
  'Quiero hablar con una persona',
]

const HANDOFF_TEXT: Record<string, string> = {
  no_information: 'No encontró la respuesta en la base',
  customer_request: 'El cliente pidió una persona',
  complaint: 'El cliente tiene una queja',
  sensitive_topic: 'Tema delicado',
}

function TraceView({ trace }: { trace: api.Trace | null }) {
  if (!trace) return <p className="text-sm text-muted">Escribe un mensaje para ver el detalle.</p>
  if (trace.kind === 'privacy_notice') {
    return <p className="text-sm">Aviso de tratamiento de datos, enviado sin usar IA.</p>
  }
  if (trace.kind === 'handoff') {
    return <p className="text-sm">Pasó la conversación a una persona sin usar IA.</p>
  }
  const tokens = (trace.input_tokens ?? 0) + (trace.output_tokens ?? 0)
  const headingClass = 'mb-1.5 text-xs tracking-wide text-muted uppercase'
  return (
    <div className="space-y-5 text-sm">
      <section>
        <h3 className={headingClass}>Fuentes consultadas</h3>
        {trace.sources?.length ? (
          <ul className="space-y-1.5">
            {trace.sources.map((source) => (
              <li key={source.entry_id} className="rounded-lg bg-raised px-3 py-2">
                {source.title}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">Ninguna</p>
        )}
      </section>
      <section>
        <h3 className={headingClass}>Herramientas</h3>
        {trace.tools?.length ? (
          <ul className="space-y-1 rounded-lg bg-raised px-3 py-2 font-mono text-xs">
            {trace.tools.map((tool, index) => (
              <li key={index} className="wrap-anywhere">
                {tool.name}({JSON.stringify(tool.input)})
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">Ninguna</p>
        )}
      </section>
      {trace.handoff && (
        <section>
          <h3 className={headingClass}>Traspaso</h3>
          <p className="text-warn-text">{HANDOFF_TEXT[trace.handoff] ?? trace.handoff}</p>
        </section>
      )}
      <p className="flex justify-between gap-3 border-t border-line pt-3 text-muted">
        <span>
          {trace.model} · {tokens.toLocaleString('es-CO')} tokens
        </span>
        {trace.cost_usd !== undefined && <span>USD {trace.cost_usd.toFixed(4)}</span>}
      </p>
    </div>
  )
}

export function SimulatorPage() {
  const { company } = useSession()
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState('')

  const chat = useQuery({
    queryKey: simulatorKey,
    queryFn: ({ signal }) => api.getSimulatorConversation(signal),
    refetchInterval: (query) =>
      query.state.data?.status === 'bot' && query.state.data.messages.at(-1)?.author === 'customer'
        ? WAITING_POLL_MS
        : false,
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: simulatorKey })
  const send = useMutation({ mutationFn: api.sendSimulatorMessage, onSettled: refresh })
  const reset = useMutation({ mutationFn: api.resetSimulator, onSettled: refresh })

  const messages = chat.data?.messages ?? []
  const lastTrace = messages.findLast((message) => message.author === 'assistant')?.trace ?? null
  const waiting = chat.data?.status === 'bot' && messages.at(-1)?.author === 'customer'

  const submit = (content: string) => {
    const text = content.trim()
    if (!text || send.isPending) return
    send.mutate(text, { onSuccess: () => setDraft('') })
  }
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    submit(draft)
  }

  if (chat.error instanceof ApiError && chat.error.status === 404) {
    return (
      <Page>
        <PageHeader title="Simulador" />
        <p className="text-muted">El simulador no está disponible en este entorno.</p>
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader
        title="Simulador"
        subtitle="Habla con el asistente como si fueras un cliente. Funciona igual que en WhatsApp, sin conectar un número."
        actions={
          <Button variant="subtle" disabled={reset.isPending} onClick={() => reset.mutate()}>
            Reiniciar chat
          </Button>
        }
      />
      {chat.isError && <ErrorNotice error={chat.error} onRetry={() => void chat.refetch()} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr_1.2fr]">
        <section aria-label="Prueba esto" className="space-y-2.5">
          <h2 className="text-sm tracking-wide text-muted uppercase">Prueba esto</h2>
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={send.isPending}
              onClick={() => submit(suggestion)}
              className="block w-full rounded-lg border border-line bg-surface px-4 py-3 text-left text-sm hover:bg-raised"
            >
              {suggestion}
            </button>
          ))}
          <p className="pt-2 text-xs text-muted">
            Las citas que crees aquí aparecen en{' '}
            <Link to="/citas" className="underline">
              Citas
            </Link>{' '}
            y la conversación, en Conversaciones.
          </p>
        </section>

        <section
          aria-label="Chat de prueba"
          className="flex min-h-[480px] flex-col overflow-hidden rounded-2xl border border-line bg-surface"
        >
          <header className="bg-bubble-human px-4 py-3">
            <p className="font-semibold">{company.name}</p>
            <p className="text-xs text-soft">
              {waiting
                ? 'Escribiendo…'
                : chat.data?.status === 'human'
                  ? 'Con una persona'
                  : 'Asistente'}
            </p>
          </header>
          <ol
            aria-label="Mensajes del simulador"
            className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-4"
          >
            {messages.map((message) =>
              message.author === 'system' ? (
                <li key={message.id} className="self-center text-xs text-warn-text">
                  {message.content}
                </li>
              ) : (
                <li
                  key={message.id}
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
                    message.author === 'customer'
                      ? 'self-end bg-bubble-human'
                      : 'self-start bg-bubble-customer'
                  }`}
                >
                  {message.content}
                  <span className="mt-1 block text-xs text-soft">
                    {formatTime(message.created_at, company.timezone)}
                  </span>
                </li>
              ),
            )}
          </ol>
          {send.isError && (
            <div className="px-4">
              <ErrorNotice error={send.error} />
            </div>
          )}
          <form onSubmit={handleSubmit} className="flex gap-2 border-t border-line p-3">
            <input
              aria-label="Mensaje de prueba"
              placeholder="Escribe un mensaje"
              className={inputClass}
              maxLength={4096}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <Button type="submit" disabled={send.isPending || !draft.trim()}>
              Enviar
            </Button>
          </form>
        </section>

        <Card title="Qué hizo el asistente">
          <TraceView trace={lastTrace} />
        </Card>
      </div>
    </Page>
  )
}
