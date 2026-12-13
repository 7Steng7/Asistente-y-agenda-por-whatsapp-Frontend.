import { screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { INVITATION_TOKEN } from './mocks/panelHandlers'
import { renderApp } from './renderApp'

it('creates an invitation and shows its link only once', async () => {
  const { user } = renderApp('/equipo', { userId: 'u1' })
  await user.type(await screen.findByLabelText('Nombre'), 'Diego Vargas')
  await user.type(screen.getByLabelText('Correo'), 'diego@ejemplo.com')
  await user.click(screen.getByRole('button', { name: 'Crear invitación' }))

  const notice = await screen.findByRole('status')
  expect(notice).toHaveTextContent('Solo se muestra esta vez')
  expect(notice).toHaveTextContent(`/invitacion#token=${INVITATION_TOKEN}`)
  expect(await screen.findByText(/diego@ejemplo.com · Invitada por Laura/)).toBeVisible()
  expect(screen.getByLabelText('Nombre')).toHaveValue('')
})

it('explains why an email cannot be invited', async () => {
  const { user } = renderApp('/equipo', { userId: 'u1' })
  await user.type(await screen.findByLabelText('Nombre'), 'Camila')
  await user.type(screen.getByLabelText('Correo'), 'recepcion@ejemplo.com')
  await user.click(screen.getByRole('button', { name: 'Crear invitación' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Ese correo ya tiene una cuenta.')
})

it('cancels an invitation and deactivates a member', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  const { user } = renderApp('/equipo', { userId: 'u1' })
  await user.click(
    await screen.findByRole('button', {
      name: 'Cancelar la invitación de auxiliar@ejemplo.com',
    }),
  )
  await waitFor(() => expect(screen.queryByText(/auxiliar@ejemplo.com/)).not.toBeInTheDocument())

  await user.click(screen.getByRole('button', { name: 'Desactivar a Camila Rojas' }))
  const row = (await screen.findByText('Desactivada')).closest('tr')!
  expect(within(row).getByText('Camila Rojas')).toBeVisible()
})

it('lets an invited person create a password from the link, and clears the token', async () => {
  const { user, router } = renderApp(`/invitacion#token=${INVITATION_TOKEN}`)
  await waitFor(() => expect(router.state.location.hash).toBe(''))

  await user.type(await screen.findByLabelText('Contraseña'), 'corta')
  expect(screen.getByText(/Entre 15 y 128 caracteres/)).toHaveClass('text-danger-text')
  await user.type(screen.getByLabelText('Contraseña'), ' pero ahora sí bastante larga')
  await user.type(screen.getByLabelText('Repite la contraseña'), 'otra cosa')
  expect(screen.getByText('Las contraseñas no coinciden.')).toBeVisible()
  await user.clear(screen.getByLabelText('Repite la contraseña'))
  await user.type(
    screen.getByLabelText('Repite la contraseña'),
    'corta pero ahora sí bastante larga',
  )
  await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))
  expect(await screen.findByRole('heading', { name: 'Tu cuenta está lista' })).toBeVisible()
  expect(screen.getByText(/auxiliar@ejemplo.com/)).toBeVisible()
})

it('explains that an invitation link is not valid', async () => {
  const { user } = renderApp('/invitacion#token=wrong')
  const password = 'una frase bastante larga y segura'
  await user.type(await screen.findByLabelText('Contraseña'), password)
  await user.type(screen.getByLabelText('Repite la contraseña'), password)
  await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))
  expect(await screen.findByRole('heading', { name: 'La invitación no es válida' })).toBeVisible()
})

it('explains a link without a token', async () => {
  renderApp('/invitacion')
  expect(await screen.findByRole('heading', { name: 'La invitación no es válida' })).toBeVisible()
})
