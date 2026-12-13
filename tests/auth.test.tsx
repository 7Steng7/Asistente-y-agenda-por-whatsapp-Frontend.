import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, it } from 'vitest'
import { problem } from './mocks/handlers'
import { renderApp } from './renderApp'
import { server } from './setup'

async function logIn(user: ReturnType<typeof renderApp>['user'], email: string) {
  await user.type(await screen.findByLabelText('Correo'), email)
  await user.type(screen.getByLabelText('Contraseña'), 'anything')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
}

it('asks for login and then returns to the requested page', async () => {
  const { user, router } = renderApp('/citas')
  await logIn(user, 'demo@atiende.app')
  expect(await screen.findByRole('heading', { name: 'Citas' })).toBeVisible()
  expect(router.state.location.pathname).toBe('/citas')
})

it('reports wrong credentials', async () => {
  const { user } = renderApp('/login')
  await logIn(user, 'nobody@example.com')
  expect(await screen.findByRole('alert')).toHaveTextContent('no son correctos')
})

it('hides the owner screens from reception, also by URL', async () => {
  const { router } = renderApp('/consumo', { userId: 'u2' })
  const nav = await screen.findByRole('navigation')
  expect(within(nav).getByRole('link', { name: 'Citas' })).toBeVisible()
  expect(within(nav).getByRole('link', { name: 'Configuración' })).toBeVisible()
  for (const name of ['Equipo', 'Consumo de IA']) {
    expect(within(nav).queryByRole('link', { name })).not.toBeInTheDocument()
  }
  await waitFor(() => expect(router.state.location.pathname).toBe('/conversaciones'))
})

it('clears the cached data on logout', async () => {
  const { user, queryClient } = renderApp('/conversaciones', { userId: 'u1' })
  await screen.findByText('Andrea Gómez')
  await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
  expect(await screen.findByRole('heading', { name: 'Inicia sesión' })).toBeVisible()
  expect(queryClient.getQueryCache().getAll()).toHaveLength(0)
})

it('does not pretend to log out when the server did not confirm it', async () => {
  server.use(http.post('*/api/v1/auth/logout', () => HttpResponse.error()))
  const { user } = renderApp('/conversaciones', { userId: 'u1' })
  await user.click(await screen.findByRole('button', { name: 'Cerrar sesión' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('No hay conexión')
  expect(screen.getByRole('navigation')).toBeVisible()
})

it('offers to retry when the server is down at startup', async () => {
  server.use(http.get('*/api/v1/auth/session', () => HttpResponse.error(), { once: true }))
  const { user } = renderApp('/citas', { userId: 'u1' })
  await user.click(await screen.findByRole('button', { name: 'Reintentar' }))
  expect(await screen.findByRole('heading', { name: 'Citas' })).toBeVisible()
})

it('returns to login when the session expires while working', async () => {
  const { user } = renderApp('/conversaciones', { userId: 'u1' })
  await screen.findByText('Andrea Gómez')
  server.use(http.get('*/api/v1/conversations/*', () => problem(401)))
  await user.click(screen.getByText('Andrea Gómez'))
  expect(await screen.findByRole('heading', { name: 'Inicia sesión' })).toBeVisible()
})
