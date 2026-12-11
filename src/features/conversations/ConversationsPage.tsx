import { useParams } from 'react-router'
import { ConversationList } from './ConversationList'
import { ConversationView } from './ConversationView'

/** Three columns on a wide screen; on a phone, the list or the open conversation. */
export function ConversationsPage() {
  const { conversationId } = useParams()

  return (
    <div className="flex h-full">
      <div
        className={`w-full shrink-0 border-r border-line bg-surface lg:block lg:w-[300px] ${
          conversationId ? 'hidden' : ''
        }`}
      >
        <ConversationList />
      </div>
      {conversationId ? (
        // The key discards the draft and errors of the previous conversation.
        <ConversationView key={conversationId} conversationId={conversationId} />
      ) : (
        <p className="hidden flex-1 place-content-center text-center text-muted lg:grid">
          Elige una conversación para ver los mensajes.
        </p>
      )}
    </div>
  )
}
