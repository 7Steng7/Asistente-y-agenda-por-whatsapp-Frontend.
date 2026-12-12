import { http, HttpResponse, ws } from 'msw'
import type { Session } from '@/features/auth/api'
import type { Conversation } from '@/features/conversations/api'
import type { PanelEvent } from '@/shared/realtime/panelSocket'
import { createConversations, message, company, users, type MockConversation } from './data'

// Stands in for the refresh token cookie, so that a page reload keeps the session.
const SESSION_KEY = 'mock-session-user'
const API = '*/api/v1'

let conversations = createConversations()

export function resetMocks() {
  conversations = createConversations()
  sessionStorage.removeItem(SESSION_KEY)
}

export function startMockSession(userId: string) {
  sessionStorage.setItem(SESSION_KEY, userId)
}

const panel = ws.link('ws://*/api/v1/ws/panel')

function broadcast(event: PanelEvent) {
  panel.broadcast(JSON.stringify(event))
}

/** A message from a customer, as if it had come in through WhatsApp. */
export function receiveCustomerMessage(conversationId: string, content: string) {
  find(conversationId)?.messages.push(message('customer', content))
  broadcast({ type: 'message.created', conversation_id: conversationId })
}

const problem = (status: number, title: string) =>
  HttpResponse.json({ type: 'about:blank', title, status }, { status })

const find = (id: unknown) => conversations.find((item) => item.id === id)

const sessionFor = (user: Session['user']): Session => ({
  access_token: `token-${user.id}`,
  user,
  company,
})

const currentUser = (request: Request) =>
  users.find((user) => request.headers.get('Authorization') === `Bearer token-${user.id}`)

function toConversation(item: MockConversation): Conversation {
  const last = item.messages.filter(({ author }) => author !== 'system').at(-1)!
  return {
    id: item.id,
    contact: item.contact,
    status: item.status,
    assigned_to: item.assigned_to,
    outcome: item.outcome,
    last_message: { content: last.content, created_at: last.created_at },
  }
}

export const handlers = [
  http.post(`${API}/auth/login`, async ({ request }) => {
    const { email } = (await request.json()) as { email: string }
    const user = users.find((item) => item.email === email)
    if (!user) return problem(401, 'Invalid credentials')
    startMockSession(user.id)
    return HttpResponse.json(sessionFor(user))
  }),

  http.post(`${API}/auth/refresh`, () => {
    const user = users.find((item) => item.id === sessionStorage.getItem(SESSION_KEY))
    return user ? HttpResponse.json(sessionFor(user)) : problem(401, 'No session')
  }),

  http.post(`${API}/auth/logout`, () => {
    sessionStorage.removeItem(SESSION_KEY)
    return new HttpResponse(null, { status: 204 })
  }),

  // Falls through to the handlers below when the request is authenticated.
  http.all(`${API}/*`, ({ request }) => {
    if (!currentUser(request)) return problem(401, 'Invalid access token')
  }),

  http.get(`${API}/conversations`, ({ request }) => {
    const params = new URL(request.url).searchParams
    const status = params.get('status')
    const q = params.get('q')?.toLowerCase() ?? ''
    const items = conversations
      .filter((item) => !status || item.status === status)
      .filter(({ contact }) => `${contact.name ?? ''} ${contact.phone}`.toLowerCase().includes(q))
      .map(toConversation)
      .sort((a, b) => b.last_message.created_at.localeCompare(a.last_message.created_at))
    return HttpResponse.json({ items, next_cursor: null })
  }),

  http.get(`${API}/conversations/counts`, () =>
    HttpResponse.json({ human: conversations.filter((item) => item.status === 'human').length }),
  ),

  http.get(`${API}/conversations/:id`, ({ params }) => {
    const item = find(params.id)
    if (!item) return problem(404, 'Conversation not found')
    return HttpResponse.json({ ...toConversation(item), profile: item.profile })
  }),

  http.get(`${API}/conversations/:id/messages`, ({ params, request }) => {
    const item = find(params.id)
    if (!item) return problem(404, 'Conversation not found')
    const start = Number(new URL(request.url).searchParams.get('cursor') ?? 0)
    const end = start + 20
    const newestFirst = item.messages.toReversed()
    return HttpResponse.json({
      items: newestFirst.slice(start, end),
      next_cursor: end < newestFirst.length ? String(end) : null,
    })
  }),

  http.post(`${API}/conversations/:id/messages`, async ({ params, request }) => {
    const item = find(params.id)
    const user = currentUser(request)!
    if (!item) return problem(404, 'Conversation not found')
    if (item.assigned_to?.id !== user.id) return problem(409, 'Conversation not taken by you')
    const { content } = (await request.json()) as { content: string }
    const created = message('human', content, 0, { author_name: user.name, delivery_status: 'sent' })
    item.messages.push(created)
    broadcast({ type: 'message.created', conversation_id: item.id })
    return HttpResponse.json(created, { status: 201 })
  }),

  http.post(`${API}/conversations/:id/takeover`, ({ params, request }) => {
    const item = find(params.id)
    const user = currentUser(request)!
    if (!item) return problem(404, 'Conversation not found')
    item.status = 'human'
    item.assigned_to = { id: user.id, name: user.name }
    item.messages.push(message('system', `Conversación tomada por ${user.name}`))
    broadcast({ type: 'conversation.updated', conversation_id: item.id })
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${API}/conversations/:id/release`, ({ params }) => {
    const item = find(params.id)
    if (!item) return problem(404, 'Conversation not found')
    item.status = 'bot'
    item.assigned_to = null
    item.messages.push(message('system', 'Conversación devuelta al asistente'))
    broadcast({ type: 'conversation.updated', conversation_id: item.id })
    return new HttpResponse(null, { status: 204 })
  }),

  panel.addEventListener('connection', ({ client }) => {
    client.addEventListener('message', ({ data }) => {
      const { type, access_token } = JSON.parse(String(data))
      const valid = type === 'auth' && users.some((user) => access_token === `token-${user.id}`)
      if (valid) client.send(JSON.stringify({ type: 'ready' }))
      else client.close(4401)
    })
  }),
]
