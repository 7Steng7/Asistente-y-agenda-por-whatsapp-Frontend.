import { useState, type FormEvent } from 'react'
import { useSession } from '@/features/auth/authContext'
import { fieldErrors } from '@/shared/api/errorMessage'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { Card, LinkButton, Page, PageHeader } from '@/shared/ui/Page'
import { inputClass, SelectField, TextAreaField, TextField } from '@/shared/ui/TextField'
import {
  WEEKDAY_LABELS,
  WEEKDAYS,
  type CompanyPatch,
  type CompanySettings,
  type Faq,
  type Weekday,
} from './api'
import { FaqSuggestions } from './FaqSuggestions'
import { useCompany, useUpdateCompany } from './queries'

type Draft = Omit<CompanySettings, 'id' | 'whatsapp_connected'>

const NOTICE_OPTIONS = [
  { value: 0, label: 'Sin anticipación' },
  { value: 30, label: '30 minutos' },
  { value: 60, label: '1 hora' },
  { value: 120, label: '2 horas' },
  { value: 240, label: '4 horas' },
  { value: 1440, label: '1 día' },
]

function timeZones(current: string) {
  const zones = Intl.supportedValuesOf?.('timeZone') ?? []
  return zones.includes(current) ? zones : [current, ...zones]
}

function toDraft(settings: CompanySettings): Draft {
  const { name, timezone, about, faqs, services, opening_hours, booking, retention_days } =
    structuredClone(settings)
  return { name, timezone, about, faqs, services, opening_hours, booking, retention_days }
}

/** What PATCH expects: a service the API has not seen yet goes without id. */
function toPatch(draft: Draft): CompanyPatch {
  return {
    ...draft,
    services: draft.services.map(({ id, ...service }) => (id ? { id, ...service } : service)),
  }
}

function FieldError({ errors, path }: { errors: Record<string, string>; path: string }) {
  const message = Object.entries(errors).find(
    ([field]) => field === path || field.startsWith(`${path}.`),
  )?.[1]
  return message ? <p className="mt-1 text-xs text-danger-text">{message}</p> : null
}

export function SettingsPage() {
  const isOwner = useSession().user.role === 'owner'
  const company = useCompany()
  const update = useUpdateCompany()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saved, setSaved] = useState(false)

  if (!company.data) {
    return (
      <Page>
        <PageHeader title="Configuración del negocio" />
        {company.isError ? (
          <ErrorNotice error={company.error} onRetry={() => void company.refetch()} />
        ) : (
          <p className="text-muted">Cargando…</p>
        )}
      </Page>
    )
  }

  // The form edits a copy; the server's version stays until it is saved.
  const form = draft ?? toDraft(company.data)
  const errors = fieldErrors(update.error)
  const change = (next: Partial<Draft>) => {
    setSaved(false)
    setDraft({ ...form, ...next })
  }

  const setHours = (day: Weekday, blocks: Draft['opening_hours'][Weekday]) =>
    change({ opening_hours: { ...form.opening_hours, [day]: blocks } })

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    update.mutate(toPatch(form), {
      onSuccess: (settings) => {
        setDraft(toDraft(settings))
        setSaved(true)
      },
    })
  }

  const onFaqAdded = (faq: Faq) => {
    // The FAQ was saved on its own: the open form must not drop it on the next save.
    if (draft) setDraft({ ...draft, faqs: [...draft.faqs, faq] })
  }

  return (
    <Page>
      <form onSubmit={handleSubmit} className="space-y-6">
        <PageHeader
          title="Configuración del negocio"
          subtitle={
            isOwner
              ? 'Todo lo que el asistente usa para responder y agendar.'
              : 'Solo el dueño puede cambiar esta información.'
          }
          actions={
            isOwner && (
              <Button type="submit" disabled={update.isPending || !draft}>
                {update.isPending ? 'Guardando…' : 'Guardar cambios'}
              </Button>
            )
          }
        />
        {update.isError && <ErrorNotice error={update.error} />}
        {saved && (
          <p role="status" className="text-sm text-accent-text">
            Cambios guardados.
          </p>
        )}

        <fieldset disabled={!isOwner} className="min-w-0 space-y-6">
          <Card title="Datos del negocio">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <TextField
                  label="Nombre"
                  value={form.name}
                  maxLength={100}
                  required
                  onChange={(event) => change({ name: event.target.value })}
                />
                <FieldError errors={errors} path="name" />
              </div>
              <div>
                <SelectField
                  label="Zona horaria"
                  value={form.timezone}
                  onChange={(event) => change({ timezone: event.target.value })}
                >
                  {timeZones(form.timezone).map((zone) => (
                    <option key={zone}>{zone}</option>
                  ))}
                </SelectField>
                <FieldError errors={errors} path="timezone" />
              </div>
              <div className="md:col-span-2">
                <TextAreaField
                  label="Sobre el negocio"
                  hint="Dirección, cómo llegar, medios de pago… El asistente responde con esto."
                  value={form.about}
                  maxLength={4000}
                  onChange={(event) => change({ about: event.target.value })}
                />
              </div>
              <p className="text-sm md:col-span-2">
                WhatsApp:{' '}
                {company.data.whatsapp_connected ? (
                  <span className="text-accent-text">conectado</span>
                ) : (
                  <span className="text-warn-text">sin conectar</span>
                )}
              </p>
            </div>
          </Card>

          <Card
            title="Servicios"
            actions={
              isOwner && (
                <LinkButton
                  onClick={() =>
                    change({
                      services: [
                        ...form.services,
                        { name: '', duration_minutes: 30, price: null, description: '' },
                      ],
                    })
                  }
                >
                  + Agregar servicio
                </LinkButton>
              )
            }
          >
            {form.services.length === 0 && (
              <p className="text-sm text-muted">Sin servicios: el asistente no puede agendar.</p>
            )}
            <ul className="space-y-4">
              {form.services.map((service, index) => {
                const set = (next: Partial<typeof service>) =>
                  change({
                    services: form.services.map((item, i) =>
                      i === index ? { ...item, ...next } : item,
                    ),
                  })
                return (
                  <li
                    key={service.id ?? `new-${index}`}
                    aria-label={service.name || 'Servicio nuevo'}
                    className="grid grid-cols-1 gap-3 rounded-lg border border-line p-3 md:grid-cols-[2fr_1fr_1fr_auto]"
                  >
                    <div>
                      <TextField
                        label="Servicio"
                        value={service.name}
                        maxLength={80}
                        required
                        onChange={(event) => set({ name: event.target.value })}
                      />
                      <FieldError errors={errors} path={`services.${index}.name`} />
                    </div>
                    <div>
                      <TextField
                        label="Duración (min)"
                        type="number"
                        min={5}
                        max={480}
                        step={5}
                        value={service.duration_minutes}
                        required
                        onChange={(event) => set({ duration_minutes: Number(event.target.value) })}
                      />
                      <FieldError errors={errors} path={`services.${index}.duration_minutes`} />
                    </div>
                    <div>
                      <TextField
                        label="Precio"
                        type="number"
                        min={0}
                        placeholder="Según valoración"
                        value={service.price ?? ''}
                        onChange={(event) =>
                          set({
                            price: event.target.value === '' ? null : Number(event.target.value),
                          })
                        }
                      />
                      <FieldError errors={errors} path={`services.${index}.price`} />
                    </div>
                    {isOwner && (
                      <div className="self-end pb-2.5">
                        <LinkButton
                          aria-label={`Quitar ${service.name || 'servicio'}`}
                          onClick={() =>
                            change({ services: form.services.filter((_, i) => i !== index) })
                          }
                        >
                          Quitar
                        </LinkButton>
                      </div>
                    )}
                    <div className="md:col-span-4">
                      <TextField
                        label="Notas para el asistente"
                        value={service.description}
                        maxLength={500}
                        onChange={(event) => set({ description: event.target.value })}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
            <FieldError errors={errors} path="services" />
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Horario de atención">
              <p className="mb-3 text-sm text-muted">
                En bloques de 15 minutos. Para una pausa, usa dos bloques.
              </p>
              <div className="space-y-3">
                {WEEKDAYS.map((day) => {
                  const blocks = form.opening_hours[day] ?? []
                  return (
                    <div key={day} role="group" aria-label={WEEKDAY_LABELS[day]}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="w-24 text-sm font-semibold">{WEEKDAY_LABELS[day]}</span>
                        {blocks.length === 0 && <span className="text-sm text-muted">Cerrado</span>}
                        {isOwner && blocks.length < 6 && (
                          <LinkButton
                            onClick={() =>
                              setHours(day, [...blocks, { start: '08:00', end: '12:00' }])
                            }
                          >
                            + Bloque
                          </LinkButton>
                        )}
                      </div>
                      {blocks.map((block, index) => {
                        const setBlock = (next: Partial<typeof block>) =>
                          setHours(
                            day,
                            blocks.map((item, i) => (i === index ? { ...item, ...next } : item)),
                          )
                        return (
                          <div key={index} className="mt-2 flex items-center gap-2 sm:pl-24">
                            <input
                              type="time"
                              step={900}
                              aria-label={`${WEEKDAY_LABELS[day]}, apertura`}
                              className={`${inputClass} min-w-0`}
                              value={block.start}
                              onChange={(event) => setBlock({ start: event.target.value })}
                            />
                            <span aria-hidden="true">–</span>
                            <input
                              type="time"
                              step={900}
                              aria-label={`${WEEKDAY_LABELS[day]}, cierre`}
                              className={`${inputClass} min-w-0`}
                              value={block.end}
                              onChange={(event) => setBlock({ end: event.target.value })}
                            />
                            {isOwner && (
                              <LinkButton
                                aria-label={`Quitar bloque del ${WEEKDAY_LABELS[day].toLowerCase()}`}
                                onClick={() =>
                                  setHours(
                                    day,
                                    blocks.filter((_, i) => i !== index),
                                  )
                                }
                              >
                                Quitar
                              </LinkButton>
                            )}
                          </div>
                        )
                      })}
                      <div className="sm:pl-24">
                        <FieldError errors={errors} path={`opening_hours.${day}`} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </Card>

            <Card title="Reglas para agendar">
              <div className="space-y-4">
                <SelectField
                  label="Anticipación mínima para agendar por chat"
                  value={form.booking.min_notice_minutes}
                  onChange={(event) =>
                    change({
                      booking: { ...form.booking, min_notice_minutes: Number(event.target.value) },
                    })
                  }
                >
                  {NOTICE_OPTIONS.some((o) => o.value === form.booking.min_notice_minutes) || (
                    <option value={form.booking.min_notice_minutes}>
                      {form.booking.min_notice_minutes} minutos
                    </option>
                  )}
                  {NOTICE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectField>
                <div>
                  <TextField
                    label="Hasta cuántos días adelante"
                    type="number"
                    min={1}
                    max={365}
                    value={form.booking.max_days_ahead}
                    onChange={(event) =>
                      change({
                        booking: { ...form.booking, max_days_ahead: Number(event.target.value) },
                      })
                    }
                  />
                  <FieldError errors={errors} path="booking" />
                </div>
                <div>
                  <TextField
                    label="Retención de conversaciones (días)"
                    type="number"
                    min={30}
                    max={365}
                    value={form.retention_days}
                    onChange={(event) => change({ retention_days: Number(event.target.value) })}
                  />
                  <p className="mt-1 text-xs text-muted">Entre 30 y 365 días.</p>
                  <FieldError errors={errors} path="retention_days" />
                </div>
              </div>
            </Card>
          </div>

          <Card
            title="Preguntas frecuentes"
            actions={
              isOwner && (
                <LinkButton
                  onClick={() => change({ faqs: [...form.faqs, { question: '', answer: '' }] })}
                >
                  + Agregar
                </LinkButton>
              )
            }
          >
            {form.faqs.length === 0 && (
              <p className="text-sm text-muted">Todavía no hay preguntas frecuentes.</p>
            )}
            <ul className="space-y-3">
              {form.faqs.map((faq, index) => {
                const set = (next: Partial<Faq>) =>
                  change({
                    faqs: form.faqs.map((item, i) => (i === index ? { ...item, ...next } : item)),
                  })
                return (
                  <li key={index} className="space-y-2 rounded-lg border border-line p-3">
                    <TextField
                      label="Pregunta"
                      value={faq.question}
                      maxLength={200}
                      required
                      onChange={(event) => set({ question: event.target.value })}
                    />
                    <FieldError errors={errors} path={`faqs.${index}.question`} />
                    <TextAreaField
                      label="Respuesta"
                      rows={2}
                      value={faq.answer}
                      maxLength={2000}
                      required
                      onChange={(event) => set({ answer: event.target.value })}
                    />
                    <FieldError errors={errors} path={`faqs.${index}.answer`} />
                    {isOwner && (
                      <LinkButton
                        onClick={() => change({ faqs: form.faqs.filter((_, i) => i !== index) })}
                      >
                        Quitar
                      </LinkButton>
                    )}
                  </li>
                )
              })}
            </ul>
          </Card>
        </fieldset>
      </form>

      <FaqSuggestions onAdded={onFaqAdded} />
    </Page>
  )
}
