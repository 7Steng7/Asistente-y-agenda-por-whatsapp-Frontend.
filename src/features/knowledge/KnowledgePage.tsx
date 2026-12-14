import { useState, type FormEvent } from 'react'
import { useSession } from '@/features/auth/authContext'
import { fieldErrors } from '@/shared/api/errorMessage'
import { formatDate } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { Card, LinkButton, Page, PageHeader } from '@/shared/ui/Page'
import { TextAreaField, TextField } from '@/shared/ui/TextField'
import type { KnowledgeEntry } from './api'
import { useCreateEntry, useDeleteEntry, useKnowledge } from './queries'

const MAX_CONTENT = 20_000

function statusText({ status, chunk_count }: KnowledgeEntry) {
  switch (status) {
    case 'pending':
      return <span className="text-warn-text">Procesando…</span>
    case 'failed':
      return (
        <span className="text-danger-text">No se pudo indexar. Bórralo y vuelve a agregarlo.</span>
      )
    case 'ready':
      return (
        <span className="text-accent-text">
          Listo · {chunk_count} {chunk_count === 1 ? 'fragmento' : 'fragmentos'}
        </span>
      )
  }
}

function NewEntryForm() {
  const create = useCreateEntry()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const errors = fieldErrors(create.error)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (create.isPending) return
    create.mutate(
      { title: title.trim(), content: content.trim() },
      {
        onSuccess: () => {
          setTitle('')
          setContent('')
        },
      },
    )
  }

  return (
    <Card title="Agregar un texto">
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="Título"
          placeholder="Políticas de cancelación"
          value={title}
          maxLength={120}
          required
          onChange={(event) => setTitle(event.target.value)}
        />
        <TextAreaField
          label="Contenido"
          rows={8}
          hint={`${content.length.toLocaleString('es-CO')} de ${MAX_CONTENT.toLocaleString('es-CO')} caracteres. Pega el texto de un documento.`}
          value={content}
          maxLength={MAX_CONTENT}
          required
          onChange={(event) => setContent(event.target.value)}
        />
        {create.isError && <ErrorNotice error={create.error} />}
        {Object.values(errors).map((message) => (
          <p key={message} className="text-xs text-danger-text">
            {message}
          </p>
        ))}
        <Button type="submit" disabled={create.isPending || !title.trim() || !content.trim()}>
          {create.isPending ? 'Guardando…' : 'Agregar a la base'}
        </Button>
      </form>
    </Card>
  )
}

export function KnowledgePage() {
  const { timezone } = useSession().company
  const knowledge = useKnowledge()
  const remove = useDeleteEntry()
  const entries = knowledge.data?.pages.flatMap((page) => page.items) ?? []

  return (
    <Page>
      <PageHeader
        title="Base de conocimiento"
        subtitle="Textos de los que el asistente saca sus respuestas. Se dividen en fragmentos y se indexan."
      />
      <NewEntryForm />

      <Card title="Textos">
        {knowledge.isError && (
          <ErrorNotice error={knowledge.error} onRetry={() => void knowledge.refetch()} />
        )}
        {remove.isError && <ErrorNotice error={remove.error} />}
        {knowledge.isPending && <p className="text-sm text-muted">Cargando…</p>}
        {knowledge.isSuccess && entries.length === 0 && (
          <p className="text-sm text-muted">Todavía no hay textos.</p>
        )}
        <ul aria-label="Textos de la base" className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {entries.map((entry) => (
            <li key={entry.id} className="space-y-1 rounded-lg border border-line p-3.5">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold wrap-anywhere">{entry.title}</p>
                <LinkButton
                  aria-label={`Borrar ${entry.title}`}
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm(`¿Borrar "${entry.title}" de la base?`)) {
                      remove.mutate(entry.id)
                    }
                  }}
                >
                  Borrar
                </LinkButton>
              </div>
              <p className="text-sm">{statusText(entry)}</p>
              <p className="line-clamp-2 text-sm text-soft">{entry.content}</p>
              <p className="text-xs text-muted">
                {entry.created_by} · {formatDate(entry.created_at, timezone)}
              </p>
            </li>
          ))}
        </ul>
        {knowledge.hasNextPage && (
          <Button
            variant="subtle"
            className="mt-4"
            disabled={knowledge.isFetchingNextPage}
            onClick={() => void knowledge.fetchNextPage()}
          >
            Ver más
          </Button>
        )}
      </Card>
    </Page>
  )
}
