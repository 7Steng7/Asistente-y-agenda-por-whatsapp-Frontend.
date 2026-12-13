const API_BASE = '/api/v1'

export interface FieldError {
  /** Path of the field, for example `body.opening_hours.monday.0.start`. */
  field: string
  message: string
}

/** Error returned by the API as RFC 9457 problem details. */
export class ApiError extends Error {
  readonly status: number
  /** Text for people, in Spanish, when the API explains what happened. */
  readonly detail: string | null
  readonly errors: FieldError[]
  readonly retryAfterSeconds: number | null

  constructor(
    status: number,
    title: string,
    {
      detail = null,
      errors = [],
      retryAfterSeconds = null,
    }: { detail?: string | null; errors?: FieldError[]; retryAfterSeconds?: number | null } = {},
  ) {
    super(title)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.errors = errors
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

// The session is an HttpOnly cookie this code never sees (ADR 0015).
let onSessionExpired: () => void = () => {}

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler
}

/** Reports that the session is over, for example when the panel socket is refused. */
export function endExpiredSession() {
  onSessionExpired()
}

async function send(path: string, { method = 'GET', body, query, signal }: RequestOptions) {
  const url = new URL(API_BASE + path, window.location.origin)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value) url.searchParams.set(key, value)
  }
  const headers = new Headers({ Accept: 'application/json' })
  if (body !== undefined) headers.set('Content-Type', 'application/json')

  return fetch(url, {
    method,
    headers,
    signal,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
  })
}

interface Problem {
  title?: string
  detail?: string
  errors?: FieldError[]
}

async function parse<T>(response: Response): Promise<T> {
  if (response.ok) {
    return (response.status === 204 ? undefined : await response.json()) as T
  }
  const problem = (await response.json().catch(() => null)) as Problem | null
  const retryAfter = Number(response.headers.get('Retry-After'))
  throw new ApiError(response.status, problem?.title ?? `HTTP ${response.status}`, {
    detail: problem?.detail ?? null,
    errors: Array.isArray(problem?.errors) ? problem.errors : [],
    retryAfterSeconds: retryAfter > 0 ? retryAfter : null,
  })
}

/** For /auth/* calls and public pages: a 401 there is an answer, not an expired session. */
export async function authRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return parse<T>(await send(path, options))
}

/** For the panel: a 401 means the session expired or was revoked, so it ends here. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options)
  if (response.status === 401) onSessionExpired()
  return parse<T>(response)
}
