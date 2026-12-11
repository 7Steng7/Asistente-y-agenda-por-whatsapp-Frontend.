import { ApiError } from './client'

/** Text for the user. The server's own wording is never shown. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'No hay conexión con el servidor. Inténtalo de nuevo.'
  switch (error.status) {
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
