import { useMutation } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { ApiError } from '@/shared/api/client'
import { DEMO, DEMO_OWNER_EMAIL, DEMO_PASSWORD, DEMO_RECEPTION_EMAIL } from '@/shared/demo'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { Logo } from '@/shared/ui/Logo'
import { TextField } from '@/shared/ui/TextField'
import { useAuth } from './authContext'

const BENEFITS = [
  'Respuestas con tus servicios, precios y horarios',
  'Citas agendadas, movidas o canceladas por chat',
  'Traspaso a una persona en tiempo real',
]

export function LoginPage() {
  const { state, login } = useAuth()
  const location = useLocation()
  const mutation = useMutation({
    mutationFn: (form: { email: string; password: string }) => login(form.email, form.password),
  })

  if (state.status === 'authenticated') {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from ?? '/'} replace />
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mutation.isPending) return
    const form = new FormData(event.currentTarget)
    mutation.mutate({
      email: String(form.get('email')).trim(),
      password: String(form.get('password')),
    })
  }

  const badCredentials = mutation.error instanceof ApiError && mutation.error.status === 401

  return (
    <div className="grid min-h-dvh lg:grid-cols-[48fr_52fr]">
      <section className="flex flex-col justify-between gap-8 bg-sidebar px-6 py-8 lg:p-16">
        <Logo />
        <div className="hidden max-w-lg lg:block">
          <h1 className="text-4xl leading-tight font-bold">
            Tu recepción en WhatsApp, abierta las 24 horas.
          </h1>
          <p className="mt-5 text-lg text-soft">
            Responde con la información de tu negocio, agenda citas con disponibilidad real y te pasa
            la conversación cuando hace falta.
          </p>
          <ul className="mt-7 space-y-3">
            {BENEFITS.map((benefit) => (
              <li key={benefit} className="flex gap-3">
                <span aria-hidden="true" className="text-accent-text">
                  ✓
                </span>
                {benefit}
              </li>
            ))}
          </ul>
        </div>
        <p className="hidden text-sm text-muted lg:block">
          Tratamiento de datos según la Ley 1581 de 2012
        </p>
      </section>

      <main className="flex items-start justify-center px-4 py-8 lg:items-center">
        <div className="w-full max-w-[400px] rounded-2xl border border-line bg-surface p-6 sm:p-10">
          <h2 className="text-2xl font-bold">Inicia sesión</h2>
          <p className="mt-1 text-muted">Entra al panel de tu negocio.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <TextField
              label="Correo"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="tu@negocio.com"
              defaultValue={DEMO ? DEMO_OWNER_EMAIL : undefined}
              required
            />
            <TextField
              label="Contraseña"
              name="password"
              type="password"
              autoComplete="current-password"
              defaultValue={DEMO ? DEMO_PASSWORD : undefined}
              required
            />
            {DEMO && (
              <p className="text-sm text-muted">
                Es una demo con datos de ejemplo: los datos de acceso ya están puestos. Para ver el
                panel de la recepción, entra con {DEMO_RECEPTION_EMAIL}.
              </p>
            )}
            {badCredentials && (
              <p role="alert" className="text-sm text-danger-text">
                El correo o la contraseña no son correctos.
              </p>
            )}
            {mutation.isError && !badCredentials && <ErrorNotice error={mutation.error} />}
            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? 'Entrando…' : 'Entrar'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
