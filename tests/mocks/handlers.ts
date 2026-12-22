import { http, HttpResponse, ws } from 'msw'
import type { Session } from '@/features/auth/api'
import type { Conversation } from '@/features/conversations/api'
import type { PanelEvent } from '@/shared/realtime/panelSocket'
import { createConversations, message, company, users, type MockConversation } from './data'
import {
  createPrivatePanelHandlers,
  createPublicPanelHandlers,
  resetPanelMocks,
} from './panelHandlers'

// Stands in for the HttpOnly session cookie, so that a page reload keeps the session.
const SESSION_KEY = 'mock-session-user'
const API = '*/api/v1'

let conversations = createConversations()

export function resetMocks() {
  conversations = createConversations()
  resetPanelMocks()
  sessionStorage.removeItem(SESSION_KEY)
}

export function startMockSession(userId: string) {
  sessionStorage.setItem(SESSION_KEY, userId)
}

// ws:// in development and wss:// in a demo served over https.
const panel = ws.link(/^wss?:\/\/[^/]+\/api\/v1\/ws\/panel$/)

function broadcast(event: PanelEvent) {
  panel.broadcast(JSON.stringify(event))
}

/** A message from a customer, as if it had come in through WhatsApp. */
export function receiveCustomerMessage(conversationId: string, content: string) {
  find(conversationId)?.messages.push(message('customer', content))
  broadcast({ type: 'message.created', conversation_id: conversationId })
}

const TITLES: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  422: 'Unprocessable Content',
}

/** Same shape as the API: the HTTP phrase as title and, for domain errors, a Spanish detail. */
export const problem = (status: number, detail?: string, extra: Record<string, unknown> = {}) =>
  HttpResponse.json(
    { type: 'about:blank', title: TITLES[status] ?? 'Error', status, detail, ...extra },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )

const find = (id: unknown) => conversations.find((item) => item.id === id)

const sessionFor = (user: Session['user']): Session => ({ user, company })

const sessionUser = () => users.find((user) => user.id === sessionStorage.getItem(SESSION_KEY))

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
    if (!user) return problem(401)
    startMockSession(user.id)
    return HttpResponse.json(sessionFor(user))
  }),

  http.get(`${API}/auth/session`, () => {
    const user = sessionUser()
    return user ? HttpResponse.json(sessionFor(user)) : problem(401)
  }),

  http.post(`${API}/auth/logout`, () => {
    sessionStorage.removeItem(SESSION_KEY)
    return new HttpResponse(null, { status: 204 })
  }),

  ...createPublicPanelHandlers({ problem }),

  // Falls through to the handlers below when the request is authenticated.
  http.all(`${API}/*`, () => {
    if (!sessionUser()) return problem(401)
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
    if (!item) return problem(404, 'La conversación no existe.')
    return HttpResponse.json({ ...toConversation(item), profile: item.profile })
  }),

  http.get(`${API}/conversations/:id/messages`, ({ params, request }) => {
    const item = find(params.id)
    if (!item) return problem(404, 'La conversación no existe.')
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
    const user = sessionUser()!
    if (!item) return problem(404, 'La conversación no existe.')
    if (item.assigned_to?.id !== user.id)
      return problem(409, 'Toma la conversación para poder escribir.')
    const { content } = (await request.json()) as { content: string }
    const created = message('human', content, 0, {
      author_name: user.name,
      delivery_status: 'pending',
    })
    item.messages.push(created)
    broadcast({ type: 'message.created', conversation_id: item.id })
    // As the worker would: hands it to WhatsApp and reports the new status.
    setTimeout(() => {
      created.delivery_status = 'sent'
      broadcast({ type: 'message.updated', conversation_id: item.id })
    }, 300)
    return HttpResponse.json(created, { status: 201 })
  }),

  http.post(`${API}/conversations/:id/takeover`, ({ params }) => {
    const item = find(params.id)
    const user = sessionUser()!
    if (!item) return problem(404, 'La conversación no existe.')
    if (item.status === 'closed') return problem(409, 'La conversación está cerrada.')
    item.status = 'human'
    item.assigned_to = { id: user.id, name: user.name }
    item.messages.push(message('system', `Conversación tomada por ${user.name}`))
    broadcast({ type: 'conversation.updated', conversation_id: item.id })
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${API}/conversations/:id/release`, ({ params }) => {
    const item = find(params.id)
    if (!item) return problem(404, 'La conversación no existe.')
    if (item.status === 'closed') return problem(409, 'La conversación está cerrada.')
    item.status = 'bot'
    item.assigned_to = null
    item.messages.push(message('system', 'Conversación devuelta al asistente'))
    broadcast({ type: 'conversation.updated', conversation_id: item.id })
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${API}/conversations/:id/close`, ({ params }) => {
    const item = find(params.id)
    const user = sessionUser()!
    if (!item) return problem(404, 'La conversación no existe.')
    if (item.status !== 'closed') {
      item.status = 'closed'
      item.assigned_to = null
      item.messages.push(message('system', `Conversación cerrada por ${user.name}`))
      broadcast({ type: 'conversation.updated', conversation_id: item.id })
    }
    return new HttpResponse(null, { status: 204 })
  }),

  ...createPrivatePanelHandlers({ problem, sessionUser, broadcast }),

  panel.addEventListener('connection', ({ client }) => {
    if (sessionUser()) client.send(JSON.stringify({ type: 'ready' }))
    else client.close(4401)
  }),
]
