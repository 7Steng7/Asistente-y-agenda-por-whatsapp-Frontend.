import { useMutation } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { Logo } from '@/shared/ui/Logo'
import { TextField } from '@/shared/ui/TextField'
import { acceptInvitation } from './api'

const MIN_LENGTH = 15
const MAX_LENGTH = 128

/** Public page of the link the owner shares: `/invitacion#token=...` */
export function InvitationPage() {
  const location = useLocation()
  const navigate = useNavigate()
  // The token comes after "#" so it never reaches a server log; it is read once and
  // removed from the address bar, so it does not stay in the browser history either.
  const [token] = useState(() => new URLSearchParams(location.hash.slice(1)).get('token'))
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const accept = useMutation({
    mutationFn: () => acceptInvitation(token ?? '', password),
  })

  useEffect(() => {
    if (location.hash) void navigate(location.pathname, { replace: true })
  }, [location.hash, location.pathname, navigate])

  const tooShort = password.length > 0 && password.length < MIN_LENGTH
  const mismatch = confirmation.length > 0 && confirmation !== password
  const invalidLink = !token || (accept.error instanceof ApiError && accept.error.status === 404)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (password.length < MIN_LENGTH || password !== confirmation || accept.isPending) return
    accept.mutate()
  }

  let body
  if (accept.isSuccess) {
    body = (
      <>
        <h1 className="text-2xl font-bold">Tu cuenta está lista</h1>
        <p className="mt-2 text-muted">
          Entra con tu correo, {accept.data.email}, y la contraseña que acabas de crear.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-block rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent"
        >
          Ir a iniciar sesión
        </Link>
      </>
    )
  } else if (invalidLink) {
    body = (
      <>
        <h1 className="text-2xl font-bold">La invitación no es válida</h1>
        <p className="mt-2 text-muted">
          Puede que haya vencido o ya se haya usado. Pide al dueño del negocio una invitación nueva.
        </p>
      </>
    )
  } else {
    body = (
      <>
        <h1 className="text-2xl font-bold">Crea tu contraseña</h1>
        <p className="mt-1 text-muted">Te invitaron al panel de un negocio en Atiende.</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <TextField
              label="Contraseña"
              type="password"
              autoComplete="new-password"
              minLength={MIN_LENGTH}
              maxLength={MAX_LENGTH}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <p className={`mt-1 text-xs ${tooShort ? 'text-danger-text' : 'text-muted'}`}>
              Entre {MIN_LENGTH} y {MAX_LENGTH} caracteres. Una frase larga es fácil de recordar.
            </p>
          </div>
          <div>
            <TextField
              label="Repite la contraseña"
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              required
            />
            {mismatch && (
              <p className="mt-1 text-xs text-danger-text">Las contraseñas no coinciden.</p>
            )}
          </div>
          {accept.isError && <ErrorNotice error={accept.error} />}
          <Button type="submit" className="w-full" disabled={accept.isPending}>
            {accept.isPending ? 'Creando…' : 'Crear cuenta'}
          </Button>
        </form>
      </>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col items-center gap-8 px-4 py-10">
      <Logo />
      <main className="w-full max-w-[420px] rounded-2xl border border-line bg-surface p-6 sm:p-10">
        {body}
      </main>
    </div>
  )
}
