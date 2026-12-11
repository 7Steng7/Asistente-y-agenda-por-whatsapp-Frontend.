const API_BASE = '/api/v1'

/** Error returned by the API as RFC 9457 problem details. */
export class ApiError extends Error {
  readonly status: number
  readonly retryAfterSeconds: number | null

  constructor(status: number, title: string, retryAfterSeconds: number | null = null) {
    super(title)
    this.name = 'ApiError'
    this.status = status
    this.retryAfterSeconds = retryAfterSeconds
  }
}

export interface Page<T> {
  items: T[]
  next_cursor: string | null
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Record<string, string | undefined>
  signal?: AbortSignal
}

// The access token lives only in memory, so a script cannot read it from storage.
// The refresh token is an httpOnly cookie this code never sees (ADR 0013).
let accessToken: string | null = null
let onSessionExpired: () => void = () => {}
let pendingRefresh: Promise<unknown> | null = null

export function getAccessToken() {
  return accessToken
}

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler
}

async function send(path: string, { method = 'GET', body, query, signal }: RequestOptions) {
  const url = new URL(API_BASE + path, window.location.origin)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value) url.searchParams.set(key, value)
  }
  const headers = new Headers({ Accept: 'application/json' })
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  return fetch(url, {
    method,
    headers,
    signal,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
  })
}

async function parse<T>(response: Response): Promise<T> {
  if (response.ok) {
    return (response.status === 204 ? undefined : await response.json()) as T
  }
  const problem = (await response.json().catch(() => null)) as { title?: string } | null
  const retryAfter = Number(response.headers.get('Retry-After'))
  throw new ApiError(
    response.status,
    problem?.title ?? `HTTP ${response.status}`,
    retryAfter > 0 ? retryAfter : null,
  )
}

/** For /auth/* calls: a 401 there is an answer, not an expired access token. */
export async function authRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return parse<T>(await send(path, options))
}

/**
 * Renews the session. The refresh token rotates on every use, so concurrent calls
 * share one request in this tab, and a lock serializes the tabs of the browser.
 */
export function refreshSession<T extends { access_token: string }>(): Promise<T> {
  const refresh = async () => {
    const session = await authRequest<T>('/auth/refresh', { method: 'POST' })
    accessToken = session.access_token
    return session
  }
  pendingRefresh ??= (
    navigator.locks ? navigator.locks.request('atiende-refresh', refresh) : refresh()
  ).finally(() => {
    pendingRefresh = null
  })
  return pendingRefresh as Promise<T>
}

/** Renews an expired access token and reports the end of the session if it is over. */
export async function renewAccessToken() {
  try {
    await refreshSession()
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      accessToken = null
      onSessionExpired()
    }
    throw error
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const tokenUsed = accessToken
  const response = await send(path, options)
  if (response.status !== 401) return parse<T>(response)

  // Another request may have renewed the token while this one was in flight.
  if (accessToken === tokenUsed) await renewAccessToken()
  return parse<T>(await send(path, options))
}
