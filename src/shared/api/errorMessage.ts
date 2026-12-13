import { ApiError } from './client'

/**
 * Statuses whose `detail` the API writes for people, in Spanish: domain rules such as
 * "Ese horario ya no está disponible." The rest get a fixed text from here.
 */
const DETAIL_STATUSES = new Set([400, 404, 409, 422])

/** Text for the user. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'No hay conexión con el servidor. Inténtalo de nuevo.'
  // Field errors come from validation and are shown next to each field, not here.
  if (error.status === 422 && error.errors.length > 0) {
    return 'Hay datos que no son válidos. Revisa los campos marcados.'
  }
  if (error.detail && DETAIL_STATUSES.has(error.status)) return error.detail
  switch (error.status) {
    case 401:
      return 'Tu sesión terminó. Vuelve a iniciar sesión.'
    case 403:
      return 'No tienes permiso para hacer esto.'
    case 404:
      return 'No encontramos lo que buscas. Puede que ya no exista.'
    case 409:
      return 'Alguien cambió esto antes que tú. Revisa el estado actual.'
    case 429:
      return error.retryAfterSeconds
        ? `Demasiados intentos. Espera ${error.retryAfterSeconds} segundos.`
        : 'Demasiados intentos. Espera un momento.'
    default:
      return 'Algo salió mal. Inténtalo de nuevo.'
  }
}

// Messages of the API's own validators, already in Spanish. The rest come from the
// validation library in English and get a generic text.
const OWN_MESSAGE = /^Value error, (.+)$/

/**
 * Validation errors by field, keyed by the path without the `body.` prefix, for example
 * `services.0.name`. Lets a form mark the exact field the API rejected.
 */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || error.status !== 422) return {}
  return Object.fromEntries(
    error.errors.map(({ field, message }) => [
      field.replace(/^body\./, ''),
      OWN_MESSAGE.exec(message)?.[1] ?? 'Este valor no es válido.',
    ]),
  )
}
