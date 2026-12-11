import { ws } from 'msw'
import { expect, it, vi } from 'vitest'
import { getAccessToken, setAccessToken } from '@/shared/api/client'
import { connectPanelSocket } from '@/shared/realtime/panelSocket'
import { startMockSession } from './mocks/handlers'
import { server } from './setup'

it('renews an expired token and reconnects', async () => {
  startMockSession('u1')
  setAccessToken('expired')
  const onStatus = vi.fn()
  const onReady = vi.fn()

  const disconnect = connectPanelSocket({ onStatus, onReady, onEvent: vi.fn() })
  await vi.waitFor(() => expect(onReady).toHaveBeenCalledTimes(1), { timeout: 3000 })
  disconnect()

  expect(getAccessToken()).toBe('token-u1')
  expect(onStatus.mock.calls.flat()).toContain('offline')
  expect(onStatus).toHaveBeenLastCalledWith('live')
})

it('does not put the token in the URL', async () => {
  setAccessToken('token-u1')
  const urls: string[] = []
  server.use(
    ws.link('ws://*/api/v1/ws/panel').addEventListener('connection', ({ client }) => {
      urls.push(client.url.href)
    }),
  )
  const disconnect = connectPanelSocket({ onStatus: vi.fn(), onReady: vi.fn(), onEvent: vi.fn() })
  await vi.waitFor(() => expect(urls).toHaveLength(1))
  disconnect()
  expect(urls[0]).not.toContain('token-u1')
})
