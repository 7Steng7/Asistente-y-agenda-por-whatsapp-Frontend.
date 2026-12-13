import { useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '@/features/auth/authContext'
import {
  addDays,
  dayKey,
  formatTime,
  formatWeekday,
  formatWeekRange,
  weekStart,
  zonedInstant,
} from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import {
  Card,
  cellClass,
  LinkButton,
  Page,
  PageHeader,
  StatTile,
  tableClass,
  theadClass,
} from '@/shared/ui/Page'
import type { Appointment } from './api'
import { useAppointments, useCancelAppointment, useRescheduleAppointment } from './queries'
import { SlotPicker } from './SlotPicker'

const STATUS_LABELS = {
  confirmed: 'Confirmada',
  rescheduled: 'Movida',
  cancelled: 'Cancelada',
}

function AppointmentCard({
  appointment,
  timeZone,
}: {
  appointment: Appointment
  timeZone: string
}) {
  const cancelled = appointment.status === 'cancelled'
  const byAssistant = appointment.created_by === 'assistant'
  return (
    <li
      className={`rounded-lg px-2.5 py-2 text-xs ${
        cancelled
          ? 'border border-dashed border-line text-muted line-through'
          : byAssistant
            ? 'bg-accent-soft text-accent-text'
            : 'bg-raised text-soft'
      }`}
    >
      <p className="font-semibold">
        {formatTime(appointment.starts_at, timeZone)} · {appointment.service_name}
      </p>
      <p className="truncate">{appointment.contact_name ?? 'Cliente sin nombre'}</p>
    </li>
  )
}

export function AppointmentsPage() {
  const { timezone } = useSession().company
  const today = dayKey(new Date(), timezone)
  const [monday, setMonday] = useState(() => weekStart(today))
  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index))
  const from = zonedInstant(monday, '00:00', timezone).toISOString()
  const to = zonedInstant(addDays(monday, 7), '00:00', timezone).toISOString()

  const appointments = useAppointments(from, to)
  const reschedule = useRescheduleAppointment()
  const cancel = useCancelAppointment()
  const [moving, setMoving] = useState<Appointment | null>(null)
  // Past appointments cannot be moved; precise enough for a page left open for hours.
  const [openedAt] = useState(() => Date.now())

  const items = appointments.data ?? []
  const active = items.filter((item) => item.status !== 'cancelled')
  const byDay = (key: string) =>
    items.filter((item) => dayKey(new Date(item.starts_at), timezone) === key)

  return (
    <Page>
      <PageHeader
        title="Citas"
        subtitle={`Semana del ${formatWeekRange(monday)}`}
        actions={
          <>
            <Button
              variant="subtle"
              aria-label="Semana anterior"
              onClick={() => setMonday(addDays(monday, -7))}
            >
              ‹
            </Button>
            <Button variant="subtle" onClick={() => setMonday(weekStart(today))}>
              Hoy
            </Button>
            <Button
              variant="subtle"
              aria-label="Semana siguiente"
              onClick={() => setMonday(addDays(monday, 7))}
            >
              ›
            </Button>
          </>
        }
      />
      <p className="text-sm text-muted">
        Para agendar una cita nueva, abre la conversación del cliente en{' '}
        <Link to="/conversaciones" className="text-accent-text underline">
          Conversaciones
        </Link>
        .
      </p>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label="Citas esta semana" value={active.length} />
        <StatTile
          label="Agendadas por el asistente"
          value={active.filter((item) => item.created_by === 'assistant').length}
          accent
        />
        <StatTile
          label="Canceladas o movidas"
          value={items.filter((item) => item.status !== 'confirmed').length}
        />
      </div>

      {appointments.isError && (
        <ErrorNotice error={appointments.error} onRetry={() => void appointments.refetch()} />
      )}

      {moving && (
        <SlotPicker
          title={`Mover la cita de ${moving.contact_name ?? 'este cliente'}`}
          serviceId={moving.service_id}
          submitLabel="Mover cita"
          pending={reschedule.isPending}
          error={reschedule.error}
          onClose={() => {
            setMoving(null)
            reschedule.reset()
          }}
          onSubmit={({ startsAt }) =>
            reschedule.mutate(
              { id: moving.id, starts_at: startsAt },
              { onSuccess: () => setMoving(null) },
            )
          }
        />
      )}

      <div className="grid gap-2 overflow-x-auto rounded-xl border border-line bg-surface p-2 sm:grid-cols-7">
        {days.map((key) => {
          const dayItems = byDay(key)
          return (
            <section
              key={key}
              aria-label={formatWeekday(`${key}T12:00:00Z`, 'UTC')}
              // On a phone, empty days would only push the list down.
              className={`rounded-lg p-2 sm:block sm:min-h-28 ${dayItems.length ? '' : 'hidden'} ${
                key === today ? 'bg-accent-soft/40' : ''
              }`}
            >
              <h2
                className={`mb-2 text-center text-sm font-semibold capitalize ${
                  key === today ? 'text-accent-text' : ''
                }`}
              >
                {formatWeekday(`${key}T12:00:00Z`, 'UTC')}
                {key === today && ' · Hoy'}
              </h2>
              <ul className="space-y-1.5">
                {dayItems.map((item) => (
                  <AppointmentCard key={item.id} appointment={item} timeZone={timezone} />
                ))}
              </ul>
            </section>
          )
        })}
      </div>

      <Card title="Citas de la semana">
        {cancel.isError && <ErrorNotice error={cancel.error} />}
        {items.length === 0 ? (
          <p className="text-sm text-muted">
            {appointments.isPending ? 'Cargando…' : 'No hay citas esta semana.'}
          </p>
        ) : (
          <div className="-mx-5 -mb-5 overflow-x-auto">
            <table className={tableClass}>
              <thead className={theadClass}>
                <tr>
                  <th className={cellClass}>Fecha y hora</th>
                  <th className={cellClass}>Cliente</th>
                  <th className={cellClass}>Servicio</th>
                  <th className={cellClass}>Origen</th>
                  <th className={cellClass}>Estado</th>
                  <th className={cellClass}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const editable =
                    item.status !== 'cancelled' && Date.parse(item.starts_at) > openedAt
                  const name = item.contact_name ?? 'Cliente sin nombre'
                  return (
                    <tr key={item.id} className="border-t border-line">
                      <td className={`${cellClass} capitalize`}>
                        {formatWeekday(item.starts_at, timezone)} ·{' '}
                        {formatTime(item.starts_at, timezone)}
                      </td>
                      <td className={`${cellClass} font-semibold`}>
                        {item.conversation_id ? (
                          <Link to={`/conversaciones/${item.conversation_id}`}>{name}</Link>
                        ) : (
                          name
                        )}
                      </td>
                      <td className={cellClass}>{item.service_name}</td>
                      <td className={cellClass}>
                        {item.created_by === 'assistant'
                          ? 'Asistente'
                          : (item.created_by_name ?? 'Panel')}
                      </td>
                      <td className={cellClass}>{STATUS_LABELS[item.status]}</td>
                      <td className={cellClass}>
                        {editable && (
                          <span className="whitespace-nowrap">
                            <LinkButton
                              aria-label={`Mover la cita de ${name}`}
                              onClick={() => setMoving(item)}
                            >
                              Mover
                            </LinkButton>
                            {' · '}
                            <LinkButton
                              aria-label={`Cancelar la cita de ${name}`}
                              disabled={cancel.isPending}
                              onClick={() => {
                                if (window.confirm(`¿Cancelar la cita de ${name}?`)) {
                                  cancel.mutate(item.id)
                                }
                              }}
                            >
                              Cancelar
                            </LinkButton>
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  )
}
