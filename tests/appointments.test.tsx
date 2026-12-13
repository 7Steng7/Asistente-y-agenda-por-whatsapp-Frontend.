import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { addDays, dayKey, weekStart } from '@/shared/lib/dates'
import { renderApp } from './renderApp'

/** A Monday two weeks ahead: open, and with every slot still in the future. */
const nextMonday = () => addDays(weekStart(dayKey(new Date(), 'America/Bogota')), 14)

async function pickFirstSlot(dialog: HTMLElement, user: ReturnType<typeof renderApp>['user']) {
  fireEvent.change(within(dialog).getByLabelText('Fecha'), { target: { value: nextMonday() } })
  const slots = await within(dialog).findAllByRole('button', { pressed: false })
  await user.click(slots[0]!)
}

const nextWeek = async (user: ReturnType<typeof renderApp>['user']) =>
  user.click(await screen.findByRole('button', { name: 'Semana siguiente' }))

it('shows the appointments of the week and who booked them', async () => {
  const { user } = renderApp('/citas', { userId: 'u2' })
  expect(await within(await screen.findByRole('table')).findByText('Pedro Arias')).toBeVisible()
  await nextWeek(user)
  const table = await screen.findByRole('table')
  expect(await within(table).findByText('Andrea Gómez')).toBeVisible()
  expect(within(table).getAllByText('Asistente')).not.toHaveLength(0)
  expect(within(table).getByText('Camila Rojas')).toBeVisible()
  expect(within(table).getByText('Cancelada')).toBeVisible()
})

it('moves an appointment to a free slot', async () => {
  const { user } = renderApp('/citas', { userId: 'u1' })
  await nextWeek(user)
  await user.click(await screen.findByRole('button', { name: 'Mover la cita de Andrea Gómez' }))
  const dialog = screen.getByRole('dialog', { name: /Mover la cita de Andrea/ })
  await pickFirstSlot(dialog, user)
  await user.click(within(dialog).getByRole('button', { name: 'Mover cita' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  await nextWeek(user)
  expect(await screen.findByText('Movida')).toBeVisible()
})

it('cancels an appointment only after confirming', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
  const { user } = renderApp('/citas', { userId: 'u1' })
  await nextWeek(user)
  const cancel = await screen.findByRole('button', { name: 'Cancelar la cita de María Pérez' })
  await user.click(cancel)
  expect(screen.queryAllByText('Cancelada')).toHaveLength(1)
  await user.click(cancel)
  await waitFor(() => expect(screen.getAllByText('Cancelada')).toHaveLength(2))
  expect(confirm).toHaveBeenCalledTimes(2)
})

it('books an appointment from the conversation of the customer', async () => {
  const { user } = renderApp('/conversaciones/c4', { userId: 'u2' })
  await user.click(await screen.findByRole('button', { name: 'Agendar cita' }))
  const dialog = screen.getByRole('dialog', { name: /Agendar cita para María/ })
  await user.selectOptions(await within(dialog).findByLabelText('Servicio'), 'limpieza')
  await pickFirstSlot(dialog, user)
  await user.click(within(dialog).getByRole('button', { name: 'Agendar' }))
  expect(await screen.findByText(/Cita agendada/)).toBeVisible()
})
