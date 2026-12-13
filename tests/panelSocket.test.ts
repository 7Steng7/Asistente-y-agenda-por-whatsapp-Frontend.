import { ws } from 'msw'
import { expect, it, vi } from 'vitest'
import { setSessionExpiredHandler } from '@/shared/api/client'
import { connectPanelSocket } from '@/shared/realtime/panelSocket'
import { startMockSession } from './mocks/handlers'
import { server } from './setup'

const panel = ws.link('ws://*/api/v1/ws/panel')
const noop = () => {}

it('connects with the session cookie and reports when it is live', async () => {
  startMockSession('u1')
  const onStatus = vi.fn()
  const onReady = vi.fn()
  const disconnect = connectPanelSocket({ onStatus, onReady, onEvent: noop })
  await vi.waitFor(() => expect(onReady).toHaveBeenCalledTimes(1))
  disconnect()
  expect(onStatus).toHaveBeenLastCalledWith('live')
})

it('ends the session without reconnecting when the server says it is over', async () => {
  const onExpired = vi.fn()
  setSessionExpiredHandler(onExpired)
  const connections = vi.fn()
  server.use(panel.addEventListener('connection', connections))

  const disconnect = connectPanelSocket({ onStatus: noop, onReady: noop, onEvent: noop })
  await vi.waitFor(() => expect(onExpired).toHaveBeenCalledTimes(1))
  await new Promise((resolve) => setTimeout(resolve, 1200))
  disconnect()
  expect(connections).toHaveBeenCalledTimes(1)
})

it('stops retrying when the server refuses the panel address', async () => {
  server.use(
    panel.addEventListener('connection', ({ client }) => {
      client.close(4403)
    }),
  )
  const onStatus = vi.fn()
  const disconnect = connectPanelSocket({ onStatus, onReady: noop, onEvent: noop })
  await vi.waitFor(() => expect(onStatus).toHaveBeenLastCalledWith('refused'))
  disconnect()
})

it('reconnects after a dropped connection', async () => {
  startMockSession('u1')
  let first = true
  server.use(
    panel.addEventListener('connection', ({ client }) => {
      if (first) {
        first = false
        client.close(1011)
      }
    }),
  )
  const onStatus = vi.fn()
  const onReady = vi.fn()
  const disconnect = connectPanelSocket({ onStatus, onReady, onEvent: noop })
  await vi.waitFor(() => expect(onReady).toHaveBeenCalledTimes(1), { timeout: 3000 })
  disconnect()
  expect(onStatus.mock.calls.flat()).toContain('offline')
})

it('passes the events on', async () => {
  startMockSession('u1')
  const onEvent = vi.fn()
  server.use(
    panel.addEventListener('connection', ({ client }) => {
      client.send(JSON.stringify({ type: 'appointment.updated', appointment_id: 'a1' }))
    }),
  )
  const disconnect = connectPanelSocket({ onStatus: noop, onReady: noop, onEvent })
  await vi.waitFor(() =>
    expect(onEvent).toHaveBeenCalledWith({ type: 'appointment.updated', appointment_id: 'a1' }),
  )
  disconnect()
})
