import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { setUsageCost } from './mocks/panelHandlers'
import { renderApp } from './renderApp'

it('shows the spending of the month against the budget', async () => {
  renderApp('/consumo', { userId: 'u1' })
  expect(await screen.findByText('1.284')).toBeVisible()
  expect(screen.getByRole('progressbar', { name: 'Presupuesto usado' })).toHaveAttribute(
    'aria-valuenow',
    '47',
  )
  expect(screen.getByText(/USD 9,40/)).toBeVisible()
  const table = screen.getByRole('table')
  expect(within(table).getAllByRole('row')).toHaveLength(2)
})

it('warns the owner on every screen when the budget runs out', async () => {
  setUsageCost(20)
  const { user } = renderApp('/conversaciones', { userId: 'u1' })
  const banner = await screen.findByText(/Se agotó el presupuesto de IA/)
  expect(banner).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Ocultar' }))
  expect(screen.queryByText(/Se agotó el presupuesto de IA/)).not.toBeInTheDocument()
})

it('does not show the budget to reception', async () => {
  setUsageCost(20)
  renderApp('/conversaciones', { userId: 'u2' })
  await screen.findByText('Andrea Gómez')
  expect(screen.queryByText(/presupuesto de IA/)).not.toBeInTheDocument()
})

it('lets the team try the assistant in the simulator', async () => {
  const { user } = renderApp('/simulador', { userId: 'u2' })
  await user.click(await screen.findByRole('button', { name: '¿Cuánto cuesta una limpieza?' }))
  const chat = screen.getByRole('list', { name: 'Mensajes del simulador' })
  expect(await within(chat).findByText(/La limpieza cuesta/, {}, { timeout: 4000 })).toBeVisible()
  expect(screen.getByText('Servicios y precios')).toBeVisible()
  expect(screen.getByText(/search_knowledge/)).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Reiniciar chat' }))
  expect(await screen.findByText('Escribe un mensaje para ver el detalle.')).toBeVisible()
})
