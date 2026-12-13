import { http, HttpResponse } from 'msw'
import { beforeEach, expect, it, vi } from 'vitest'
import { authRequest, request, setSessionExpiredHandler } from '@/shared/api/client'
import { errorMessage, fieldErrors } from '@/shared/api/errorMessage'
import { problem } from './mocks/handlers'
import { server } from './setup'

const onExpired = vi.fn()

beforeEach(() => {
  onExpired.mockReset()
  setSessionExpiredHandler(onExpired)
})

it('sends the request with the session cookie and no Authorization header', async () => {
  const seen = vi.fn()
  server.use(
    http.get('*/api/v1/thing', ({ request }) => {
      seen(request.credentials, request.headers.get('Authorization'))
      return HttpResponse.json({ ok: true })
    }),
  )
  await expect(request('/thing')).resolves.toEqual({ ok: true })
  expect(seen).toHaveBeenCalledWith('same-origin', null)
})

it('ends the session on a 401, because the cookie expired or was revoked', async () => {
  server.use(http.get('*/api/v1/thing', () => problem(401)))
  await expect(request('/thing')).rejects.toMatchObject({ status: 401 })
  expect(onExpired).toHaveBeenCalledTimes(1)
})

it('does not end the session on a 401 from an auth call, where it is an answer', async () => {
  server.use(http.post('*/api/v1/auth/login', () => problem(401)))
  await expect(authRequest('/auth/login', { method: 'POST' })).rejects.toMatchObject({
    status: 401,
  })
  expect(onExpired).not.toHaveBeenCalled()
})

it('keeps the session when the network fails', async () => {
  server.use(http.get('*/api/v1/thing', () => HttpResponse.error()))
  await expect(request('/thing')).rejects.toThrow()
  expect(onExpired).not.toHaveBeenCalled()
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

it('shows the Spanish detail of a domain conflict', async () => {
  server.use(http.post('*/api/v1/thing', () => problem(409, 'Ese horario ya no está disponible.')))
  const error = await request('/thing', { method: 'POST' }).catch((caught: unknown) => caught)
  expect(errorMessage(error)).toBe('Ese horario ya no está disponible.')
})

it('maps validation errors to fields without showing the raw messages', async () => {
  server.use(
    http.patch('*/api/v1/thing', () =>
      problem(422, 'Hay campos con valores no válidos.', {
        errors: [
          { field: 'body.services.0.name', message: 'String should have at least 1 character' },
        ],
      }),
    ),
  )
  const error = await request('/thing', { method: 'PATCH' }).catch((caught: unknown) => caught)
  expect(errorMessage(error)).toContain('Revisa los campos marcados')
  expect(fieldErrors(error)).toEqual({ 'services.0.name': 'Este valor no es válido.' })
})
