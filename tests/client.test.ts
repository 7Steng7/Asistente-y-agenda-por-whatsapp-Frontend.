import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  getAccessToken,
  request,
  setAccessToken,
  setSessionExpiredHandler,
} from '@/shared/api/client'
import { server } from './setup'

const unauthorized = () => HttpResponse.json({ title: 'Unauthorized' }, { status: 401 })

describe('request with an expired access token', () => {
  const onExpired = vi.fn()

  beforeEach(() => {
    onExpired.mockReset()
    setSessionExpiredHandler(onExpired)
    setAccessToken('old')
    server.use(
      http.get('*/api/v1/thing', ({ request }) =>
        request.headers.get('Authorization') === 'Bearer new'
          ? HttpResponse.json({ ok: true })
          : unauthorized(),
      ),
    )
  })

  it('refreshes once for concurrent requests, because the refresh token rotates', async () => {
    const refresh = vi.fn(() => HttpResponse.json({ access_token: 'new' }))
    server.use(http.post('*/api/v1/auth/refresh', refresh))

    const results = await Promise.all([request('/thing'), request('/thing'), request('/thing')])

    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }])
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(onExpired).not.toHaveBeenCalled()
  })

  it('ends the session when the refresh token is rejected', async () => {
    server.use(http.post('*/api/v1/auth/refresh', unauthorized))

    await expect(request('/thing')).rejects.toBeInstanceOf(ApiError)
    expect(onExpired).toHaveBeenCalledTimes(1)
    expect(getAccessToken()).toBeNull()
  })

  it('keeps the session when the refresh fails because of the network', async () => {
    server.use(http.post('*/api/v1/auth/refresh', () => HttpResponse.error()))

    await expect(request('/thing')).rejects.toThrow()
    expect(onExpired).not.toHaveBeenCalled()
  })
})

it('exposes the problem title and Retry-After', async () => {
  server.use(
    http.get('*/api/v1/thing', () =>
      HttpResponse.json(
        { title: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': '30' } },
      ),
    ),
  )
  await expect(request('/thing')).rejects.toMatchObject({
    status: 429,
    message: 'Too many requests',
    retryAfterSeconds: 30,
  })
})
