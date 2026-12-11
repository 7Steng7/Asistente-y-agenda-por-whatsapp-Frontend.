import { useState, type KeyboardEvent } from 'react'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { inputClass } from '@/shared/ui/TextField'
import { useSendMessage } from './queries'

// Limit of a WhatsApp text message.
const MAX_LENGTH = 4096

export function Composer({ conversationId }: { conversationId: string }) {
  const [draft, setDraft] = useState('')
  const send = useSendMessage(conversationId)

  const submit = () => {
    const content = draft.trim()
    if (!content || send.isPending) return
    // The draft stays until the server accepts it, so a failure loses nothing.
    send.mutate(content, { onSuccess: () => setDraft('') })
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className="space-y-2"
    >
      {send.isError && <ErrorNotice error={send.error} />}
      <div className="flex items-end gap-2.5">
        <textarea
          aria-label="Respuesta"
          placeholder="Escribe una respuesta…"
          rows={1}
          maxLength={MAX_LENGTH}
          className={`${inputClass} field-sizing-content max-h-40 resize-none`}
          value={draft}
          readOnly={send.isPending}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Button type="submit" variant="light" disabled={!draft.trim() || send.isPending}>
          {send.isPending ? 'Enviando…' : 'Enviar'}
        </Button>
      </div>
    </form>
  )
}
