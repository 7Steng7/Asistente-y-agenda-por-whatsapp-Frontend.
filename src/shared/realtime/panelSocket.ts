import { endExpiredSession } from '@/shared/api/client'

/**
 * Events only say what changed. The data is read again through the REST API,
 * which applies the company filter and the permissions.
 */
export type PanelEvent =
  | { type: 'message.created'; conversation_id: string }
  | { type: 'message.updated'; conversation_id: string }
  | { type: 'conversation.updated'; conversation_id: string }
  | { type: 'appointment.updated'; appointment_id: string }
  | { type: 'usage.warning'; month: string }
  | { type: 'usage.limit_reached'; month: string }

/** `refused`: the server rejected the panel's address, so retrying would not help. */
export type SocketStatus = 'connecting' | 'live' | 'offline' | 'refused'

interface PanelSocketOptions {
  onStatus: (status: SocketStatus) => void
  /** Called on every connection: events sent while offline were lost. */
  onReady: () => void
  onEvent: (event: PanelEvent) => void
}

const UNAUTHORIZED = 4401
const FORBIDDEN_ORIGIN = 4403
const MAX_DELAY_MS = 30_000

function socketUrl() {
  if (import.meta.env.VITE_WS_URL) return String(import.meta.env.VITE_WS_URL)
  return `${window.location.origin.replace(/^http/, 'ws')}/api/v1/ws/panel`
}

/**
 * Opens the panel channel and keeps it open. The browser sends the session cookie
 * with the handshake (ADR 0015). Returns a function that closes it.
 */
export function connectPanelSocket({ onStatus, onReady, onEvent }: PanelSocketOptions) {
  let socket: WebSocket | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let attempts = 0
  let stopped = false

  const scheduleReconnect = () => {
    onStatus('offline')
    // Jitter keeps all the panels from reconnecting at once after a deploy.
    const delay = Math.min(1000 * 2 ** attempts, MAX_DELAY_MS) * (0.5 + Math.random() / 2)
    attempts += 1
    timer = setTimeout(open, delay)
  }

  const open = () => {
    const current = new WebSocket(socketUrl())
    socket = current

    current.addEventListener('message', ({ data }) => {
      if (stopped) return
      const event = JSON.parse(String(data)) as PanelEvent | { type: 'ready' }
      if (event.type === 'ready') {
        attempts = 0
        onStatus('live')
        onReady()
      } else {
        onEvent(event)
      }
    })

    current.addEventListener('close', ({ code }) => {
      if (stopped) return
      if (code === UNAUTHORIZED) {
        // The session expired or was revoked: logging in again is the only way back.
        stopped = true
        onStatus('offline')
        endExpiredSession()
      } else if (code === FORBIDDEN_ORIGIN) {
        stopped = true
        onStatus('refused')
      } else {
        scheduleReconnect()
      }
    })
  }

  onStatus('connecting')
  open()

  return () => {
    stopped = true
    clearTimeout(timer)
    socket?.close()
  }
}
