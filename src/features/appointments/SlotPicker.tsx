import { useState, type FormEvent } from 'react'
import { useSession } from '@/features/auth/authContext'
import { useCompany } from '@/features/company/queries'
import { dayKey, formatTime } from '@/shared/lib/dates'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { SelectField, TextField } from '@/shared/ui/TextField'
import { useAvailability } from './queries'

interface SlotPickerProps {
  title: string
  /** Fixed when moving an appointment: only the time changes. */
  serviceId?: string
  submitLabel: string
  pending: boolean
  error: unknown
  onSubmit: (choice: { serviceId: string; startsAt: string }) => void
  onClose: () => void
}

/**
 * Offers only the times the API says are free. The API checks again when booking,
 * so a slot taken meanwhile is refused there, not here (ADR 0009).
 */
export function SlotPicker({
  title,
  serviceId: fixedService,
  submitLabel,
  pending,
  error,
  onSubmit,
  onClose,
}: SlotPickerProps) {
  const { timezone } = useSession().company
  const company = useCompany()
  const services = company.data?.services ?? []
  const [serviceId, setServiceId] = useState(fixedService ?? '')
  const [date, setDate] = useState(() => dayKey(new Date(), timezone))
  const [startsAt, setStartsAt] = useState<string | null>(null)
  const availability = useAvailability(serviceId, date)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (serviceId && startsAt && !pending) onSubmit({ serviceId, startsAt })
  }

  return (
    <form
      role="dialog"
      aria-label={title}
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-accent/40 bg-surface p-5"
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {!fixedService && (
          <SelectField
            label="Servicio"
            value={serviceId}
            onChange={(event) => {
              setServiceId(event.target.value)
              setStartsAt(null)
            }}
            required
          >
            <option value="">Elige un servicio</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name} · {service.duration_minutes} min
              </option>
            ))}
          </SelectField>
        )}
        <TextField
          label="Fecha"
          type="date"
          value={date}
          onChange={(event) => {
            setDate(event.target.value)
            setStartsAt(null)
          }}
          required
        />
      </div>

      {serviceId && date && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Horarios libres</legend>
          {availability.isPending && <p className="text-sm text-muted">Buscando horarios…</p>}
          {availability.isError && <ErrorNotice error={availability.error} />}
          {availability.data?.starts.length === 0 && (
            <p className="text-sm text-muted">No hay horarios libres ese día.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {availability.data?.starts.map((start) => (
              <button
                key={start}
                type="button"
                aria-pressed={start === startsAt}
                onClick={() => setStartsAt(start)}
                className={`rounded-full border px-3.5 py-1.5 text-sm ${
                  start === startsAt
                    ? 'border-accent bg-accent text-on-accent'
                    : 'border-accent/60 text-accent-text hover:bg-accent-soft'
                }`}
              >
                {formatTime(start, timezone)}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {error ? <ErrorNotice error={error} /> : null}
      <div className="flex justify-end gap-2.5">
        <Button variant="subtle" onClick={onClose}>
          Cerrar
        </Button>
        <Button type="submit" disabled={!startsAt || pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
