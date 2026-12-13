import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { renderApp } from './renderApp'

it('saves the changes of the owner', async () => {
  const { user } = renderApp('/configuracion', { userId: 'u1' })
  const save = await screen.findByRole('button', { name: 'Guardar cambios' })
  expect(save).toBeDisabled()

  const about = screen.getByLabelText('Sobre el negocio')
  await user.clear(about)
  await user.type(about, 'Nueva dirección: calle 10')
  await user.click(save)
  expect(await screen.findByText('Cambios guardados.')).toBeVisible()
})

it('marks the field the API rejected, with its own message', async () => {
  const { user } = renderApp('/configuracion', { userId: 'u1' })
  const monday = await screen.findByRole('group', { name: 'Lunes' })
  const opening = within(monday).getAllByLabelText('Lunes, apertura')[1]!
  fireEvent.change(opening, { target: { value: '10:00' } })
  await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Revisa los campos marcados')
  expect(within(monday).getByText('Los bloques de un día no pueden cruzarse.')).toBeVisible()
})

it('adds a service, which gets its id from the API', async () => {
  const { user } = renderApp('/configuracion', { userId: 'u1' })
  await user.click(await screen.findByRole('button', { name: '+ Agregar servicio' }))
  const added = screen.getByRole('listitem', { name: 'Servicio nuevo' })
  await user.type(within(added).getByLabelText('Servicio'), 'Ortodoncia')
  await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
  expect(await screen.findByText('Cambios guardados.')).toBeVisible()
  expect(screen.getByRole('listitem', { name: 'Ortodoncia' })).toBeVisible()
})

it('shows the settings read-only to reception, who can still answer suggestions', async () => {
  const { user } = renderApp('/configuracion', { userId: 'u2' })
  expect(await screen.findByLabelText('Nombre')).toBeDisabled()
  expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument()

  expect(await screen.findByText('¿Tienen financiación?')).toBeVisible()
  await user.type(screen.getByLabelText('Tu respuesta'), 'Sí, en 3 cuotas sin interés.')
  await user.click(screen.getByRole('button', { name: 'Agregar a preguntas frecuentes' }))
  expect(await screen.findByText('No hay preguntas pendientes.')).toBeVisible()
  await waitFor(() => expect(screen.getByDisplayValue('¿Tienen financiación?')).toBeVisible())
})

it('dismisses a suggestion', async () => {
  const { user } = renderApp('/configuracion', { userId: 'u1' })
  await user.click(await screen.findByRole('button', { name: 'Descartar' }))
  expect(await screen.findByText('No hay preguntas pendientes.')).toBeVisible()
})

it('lists the knowledge texts and shows when a new one is indexed', async () => {
  const { user } = renderApp('/conocimiento', { userId: 'u2' })
  expect(await screen.findByText('Políticas de cancelación')).toBeVisible()

  await user.type(screen.getByLabelText('Título'), 'Convenios')
  await user.type(screen.getByLabelText('Contenido'), 'Atendemos con las EPS Sura y Sanitas.')
  await user.click(screen.getByRole('button', { name: 'Agregar a la base' }))
  const list = screen.getByRole('list', { name: 'Textos de la base' })
  expect(await within(list).findByText('Procesando…')).toBeVisible()
  expect(await within(list).findByText('Listo · 1 fragmento', {}, { timeout: 6000 })).toBeVisible()
  expect(screen.getByLabelText('Título')).toHaveValue('')
}, 10_000)

it('deletes a knowledge text after confirming', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  const { user } = renderApp('/conocimiento', { userId: 'u1' })
  await user.click(await screen.findByRole('button', { name: 'Borrar Políticas de cancelación' }))
  expect(await screen.findByText('Todavía no hay textos.')).toBeVisible()
})
