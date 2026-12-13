import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, it, vi } from 'vitest'
import { receiveCustomerMessage } from './mocks/handlers'
import { renderApp } from './renderApp'
import { server } from './setup'

const findList = () => screen.findByRole('list', { name: 'Lista de conversaciones' })
const findLog = () => screen.findByRole('log', { name: 'Mensajes' })

it('filters by status and searches', async () => {
  const { user } = renderApp('/conversaciones', { userId: 'u1' })
  const list = await findList()
  await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(5))

  await user.click(await screen.findByRole('button', { name: 'Requieren persona · 2' }))
  await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(2))

  await user.type(screen.getByRole('searchbox'), '4512')
  await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(1))
  expect(within(list).getByText('Requiere persona')).toBeVisible()

  await user.type(screen.getByRole('searchbox'), 'zzz')
  expect(await screen.findByText(/Ninguna conversación coincide/)).toBeVisible()
})

it('lets a person write only after taking over, and gives the conversation back', async () => {
  const { user } = renderApp('/conversaciones/c4', { userId: 'u2' })
  expect(await screen.findByText(/El asistente está respondiendo/)).toBeVisible()
  expect(screen.queryByLabelText('Respuesta')).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Tomar conversación' }))
  await user.type(await screen.findByLabelText('Respuesta'), 'Hola, soy Camila{Enter}')
  expect(await within(await findLog()).findByText('Hola, soy Camila')).toBeVisible()
  expect(screen.getByLabelText('Respuesta')).toHaveValue('')

  await user.click(screen.getByRole('button', { name: 'Devolver al asistente' }))
  expect(await screen.findByText(/El asistente está respondiendo/)).toBeVisible()
})

it('keeps the draft when sending fails', async () => {
  server.use(
    http.post('*/api/v1/conversations/:id/messages', () =>
      HttpResponse.json({ title: 'Boom' }, { status: 500 }),
    ),
  )
  const { user } = renderApp('/conversaciones/c1', { userId: 'u1' })
  await user.type(await screen.findByLabelText('Respuesta'), 'Importante{Enter}')
  expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal')
  expect(screen.getByLabelText('Respuesta')).toHaveValue('Importante')
})

it('shows customer messages in real time, as plain text', async () => {
  renderApp('/conversaciones/c1', { userId: 'u1' })
  expect(await screen.findByText('En vivo')).toBeVisible()
  const log = await findLog()
  await within(log).findByText(/soy Laura/)

  receiveCustomerMessage('c1', '<img src=x onerror=alert(1)>')

  expect(await within(log).findByText('<img src=x onerror=alert(1)>')).toBeVisible()
  expect(log.querySelector('img')).toBeNull()
})

it('explains that a conversation does not exist', async () => {
  renderApp('/conversaciones/nope', { userId: 'u1' })
  expect(await screen.findByRole('alert')).toHaveTextContent('La conversación no existe.')
})

it('closes a conversation after confirming, and then it can no longer be taken', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  const { user } = renderApp('/conversaciones/c4', { userId: 'u1' })
  await user.click(await screen.findByRole('button', { name: 'Cerrar' }))
  expect(confirm).toHaveBeenCalled()
  expect(await screen.findByText(/Esta conversación está cerrada/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Tomar conversación' })).not.toBeInTheDocument()
  expect(await within(await findLog()).findByText(/Conversación cerrada por Laura/)).toBeVisible()
})

it('shows a sent message as pending until WhatsApp takes it', async () => {
  const { user } = renderApp('/conversaciones/c1', { userId: 'u1' })
  expect(await screen.findByText('En vivo')).toBeVisible()
  await user.type(await screen.findByLabelText('Respuesta'), 'Ya te confirmo{Enter}')
  const log = await findLog()
  expect(await within(log).findByRole('img', { name: 'Enviando' })).toBeVisible()
  await waitFor(() =>
    expect(within(log).queryByRole('img', { name: 'Enviando' })).not.toBeInTheDocument(),
  )
})
