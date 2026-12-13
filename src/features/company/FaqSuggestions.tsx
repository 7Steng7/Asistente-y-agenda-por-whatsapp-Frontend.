import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useSession } from '@/features/auth/authContext'
import { formatDate } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { Card, LinkButton } from '@/shared/ui/Page'
import { TextAreaField } from '@/shared/ui/TextField'
import type { Faq, FaqSuggestion } from './api'
import { useAddFaq, useDismissSuggestion, useFaqSuggestions } from './queries'

function SuggestionItem({
  suggestion,
  onAdded,
}: {
  suggestion: FaqSuggestion
  onAdded: (faq: Faq) => void
}) {
  const { timezone } = useSession().company
  const add = useAddFaq()
  const dismiss = useDismissSuggestion()
  const [answer, setAnswer] = useState('')

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const faq = { question: suggestion.question, answer: answer.trim() }
    if (!faq.answer) return
    add.mutate({ ...faq, suggestion_id: suggestion.id }, { onSuccess: () => onAdded(faq) })
  }

  return (
    <li className="rounded-lg border border-warn/50 bg-warn-soft/40 p-3">
      <form onSubmit={handleSubmit} className="space-y-2">
        <p className="font-semibold">{suggestion.question}</p>
        <p className="text-xs text-muted">
          El asistente no tuvo respuesta el {formatDate(suggestion.created_at, timezone)} ·{' '}
          <Link to={`/conversaciones/${suggestion.conversation_id}`} className="underline">
            Ver conversación
          </Link>
        </p>
        <TextAreaField
          label="Tu respuesta"
          rows={2}
          maxLength={2000}
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
        />
        {add.isError && <ErrorNotice error={add.error} />}
        {dismiss.isError && <ErrorNotice error={dismiss.error} />}
        <div className="flex items-center gap-4">
          <Button type="submit" disabled={!answer.trim() || add.isPending}>
            Agregar a preguntas frecuentes
          </Button>
          <LinkButton disabled={dismiss.isPending} onClick={() => dismiss.mutate(suggestion.id)}>
            Descartar
          </LinkButton>
        </div>
      </form>
    </li>
  )
}

/** Questions the assistant could not answer. Both roles may turn them into FAQs (ADR 0023). */
export function FaqSuggestions({ onAdded }: { onAdded: (faq: Faq) => void }) {
  const suggestions = useFaqSuggestions()
  return (
    <Card title="Preguntas sugeridas">
      <p className="mb-3 text-sm text-muted">
        Preguntas que el asistente no supo responder. Con una respuesta, la próxima vez sí podrá.
      </p>
      {suggestions.isError && (
        <ErrorNotice error={suggestions.error} onRetry={() => void suggestions.refetch()} />
      )}
      {suggestions.data?.length === 0 && (
        <p className="text-sm text-muted">No hay preguntas pendientes.</p>
      )}
      <ul className="space-y-3">
        {suggestions.data?.map((suggestion) => (
          <SuggestionItem key={suggestion.id} suggestion={suggestion} onAdded={onAdded} />
        ))}
      </ul>
    </Card>
  )
}
