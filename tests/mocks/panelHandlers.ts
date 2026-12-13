import { http, HttpResponse } from 'msw'
import type { Appointment } from '@/features/appointments/api'
import type { Session } from '@/features/auth/api'
import type { CompanySettings, FaqSuggestion } from '@/features/company/api'
import type { KnowledgeEntry } from '@/features/knowledge/api'
import type { SimulatorMessage } from '@/features/simulator/api'
import type { Invitation, Member } from '@/features/team/api'
import type { UsageMonth } from '@/features/usage/api'
import { addDays, dayKey, weekStart, zonedInstant } from '@/shared/lib/dates'
import type { PanelEvent } from '@/shared/realtime/panelSocket'
import { company, users } from './data'

// Screens other than conversations: settings, appointments, knowledge, team, usage and the
// simulator. Same fictional business as in docs/mockups.

const API = '*/api/v1'
const TZ = company.timezone
export const INVITATION_TOKEN = 'demo-invitation-token'

interface Helpers {
  problem: (status: number, detail?: string, extra?: Record<string, unknown>) => Response
  sessionUser: () => Session['user'] | undefined
  broadcast: (event: PanelEvent) => void
}

const today = () => dayKey(new Date(), TZ)
const at = (days: number, time: string) =>
  zonedInstant(addDays(today(), days), time, TZ).toISOString()

function createSettings(): CompanySettings {
  const weekday = [
    { start: '08:00', end: '12:00' },
    { start: '13:00', end: '18:00' },
  ]
  return {
    id: company.id,
    name: company.name,
    timezone: TZ,
    about: 'Estamos en el centro, junto al parque principal. Aceptamos efectivo y tarjeta.',
    faqs: [
      { question: '¿Tienen parqueadero?', answer: 'Sí, convenio con el parqueadero del edificio.' },
      { question: '¿Qué medios de pago aceptan?', answer: 'Efectivo, tarjeta y transferencia.' },
    ],
    services: [
      {
        id: 'valoracion',
        name: 'Valoración',
        duration_minutes: 30,
        price: null,
        description: 'Primera visita',
      },
      {
        id: 'limpieza',
        name: 'Limpieza',
        duration_minutes: 60,
        price: 120000,
        description: 'Incluye flúor',
      },
      {
        id: 'blanqueamiento',
        name: 'Blanqueamiento',
        duration_minutes: 60,
        price: 450000,
        description: 'Requiere valoración previa',
      },
    ],
    opening_hours: {
      monday: weekday,
      tuesday: weekday,
      wednesday: weekday,
      thursday: weekday,
      friday: weekday,
      saturday: [{ start: '08:00', end: '13:00' }],
      sunday: [],
    },
    booking: { min_notice_minutes: 120, max_days_ahead: 60 },
    retention_days: 90,
    whatsapp_connected: true,
  }
}

function createSuggestions(): FaqSuggestion[] {
  return [
    {
      id: 's1',
      question: '¿Tienen financiación?',
      conversation_id: 'c3',
      created_at: at(-1, '16:20'),
    },
  ]
}

function appointment(
  id: string,
  contact: [string, string],
  serviceId: string,
  startsAt: string,
  extra: Partial<Appointment> = {},
): Appointment {
  const service = createSettings().services.find((item) => item.id === serviceId)!
  return {
    id,
    contact_id: contact[0],
    contact_name: contact[1],
    service_id: serviceId,
    service_name: service.name,
    starts_at: startsAt,
    ends_at: new Date(Date.parse(startsAt) + service.duration_minutes * 60_000).toISOString(),
    status: 'confirmed',
    created_by: 'assistant',
    created_by_name: null,
    conversation_id: null,
    ...extra,
  }
}

function createAppointments(): Appointment[] {
  // Next week, so they stay in the future and on one page whatever day the tests run.
  const monday = addDays(weekStart(today()), 7)
  const on = (days: number, time: string) =>
    zonedInstant(addDays(monday, days), time, TZ).toISOString()
  return [
    appointment('a0', ['contact-c2', 'Pedro Arias'], 'limpieza', on(-7, '09:00')),
    appointment('a1', ['contact-c1', 'Andrea Gómez'], 'blanqueamiento', on(0, '11:00'), {
      conversation_id: 'c1',
    }),
    appointment('a2', ['contact-c4', 'María Pérez'], 'limpieza', on(1, '10:00'), {
      created_by: 'staff',
      created_by_name: 'Camila Rojas',
    }),
    appointment('a3', ['contact-c5', 'Julián Torres'], 'valoracion', on(0, '15:00'), {
      status: 'cancelled',
    }),
  ]
}

function createKnowledge(): KnowledgeEntry[] {
  return [
    {
      id: 'k1',
      title: 'Políticas de cancelación',
      content: 'Las citas se pueden cancelar o mover hasta 2 horas antes sin costo.',
      status: 'ready',
      chunk_count: 3,
      created_by: 'Laura Méndez',
      created_at: at(-10, '09:00'),
    },
  ]
}

function createTeam(): { members: Member[]; invitations: Invitation[] } {
  return {
    members: users.map((user) => ({ ...user, is_active: true })),
    invitations: [
      {
        id: 'i1',
        email: 'auxiliar@ejemplo.com',
        name: 'Tomás Herrera',
        role: 'reception',
        invited_by_name: 'Laura Méndez',
        created_at: at(-1, '10:00'),
        expires_at: at(2, '10:00'),
      },
    ],
  }
}

function month(key: string, cost: number, replies: number): UsageMonth {
  const budget = 20
  const percent = Math.round((cost / budget) * 100)
  return {
    month: key,
    cost_usd: cost,
    budget_usd: budget,
    percent,
    status: cost >= budget ? 'exhausted' : percent >= 80 ? 'warning' : 'ok',
    replies,
    claude_input_tokens: replies * 1500,
    claude_output_tokens: replies * 220,
    embedding_tokens: replies * 40,
  }
}

function createUsage() {
  const current = today().slice(0, 7)
  const previous = addDays(`${current}-01`, -1).slice(0, 7)
  return {
    current: month(current, 9.4, 1284),
    history: [month(current, 9.4, 1284), month(previous, 17.2, 2310)],
  }
}

let settings = createSettings()
let suggestions = createSuggestions()
let appointments = createAppointments()
let knowledge = createKnowledge()
let team = createTeam()
let usage = createUsage()
let simulator: SimulatorMessage[] = []
let nextId = 1

export function resetPanelMocks() {
  settings = createSettings()
  suggestions = createSuggestions()
  appointments = createAppointments()
  knowledge = createKnowledge()
  team = createTeam()
  usage = createUsage()
  simulator = []
}

/** For tests: puts the month of the business over a usage threshold. */
export function setUsageCost(cost: number) {
  const key = usage.current.month
  usage = { current: month(key, cost, 1284), history: [month(key, cost, 1284)] }
}

const newId = (prefix: string) => `${prefix}-new-${nextId++}`

/** Free hourly starts in the business's opening hours, like GET /availability. */
function freeStarts(serviceId: string, date: string) {
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay()
  if (weekday === 0) return []
  const taken = new Set(
    appointments.filter((item) => item.status !== 'cancelled').map((item) => item.starts_at),
  )
  const hours =
    weekday === 6
      ? ['08:00', '09:00', '10:00', '11:00']
      : ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00']
  return hours
    .map((time) => zonedInstant(date, time, TZ).toISOString())
    .filter((start) => !taken.has(start) && Date.parse(start) > Date.now())
    .filter(() => settings.services.some((service) => service.id === serviceId))
}

/** Public routes, before the session check of the main handlers. */
export function createPublicPanelHandlers({ problem }: Pick<Helpers, 'problem'>) {
  return [
    // --- Public ---------------------------------------------------------------------------
    http.post(`${API}/auth/invitations/accept`, async ({ request }) => {
      const { token, password } = (await request.json()) as { token: string; password: string }
      if (token !== INVITATION_TOKEN) return problem(404, 'La invitación no es válida o venció.')
      if (password.length < 15) {
        return problem(422, 'La contraseña debe tener entre 15 y 128 caracteres.')
      }
      return HttpResponse.json(
        { id: 'u3', name: 'Tomás Herrera', email: 'auxiliar@ejemplo.com', role: 'reception' },
        { status: 201 },
      )
    }),
  ]
}

/** Behind the session check of the main handlers. */
export function createPrivatePanelHandlers({ problem, sessionUser, broadcast }: Helpers) {
  const ownerOnly = () => (sessionUser()?.role === 'owner' ? undefined : problem(403))
  const announce = (item: Appointment) => {
    broadcast({ type: 'appointment.updated', appointment_id: item.id })
    return HttpResponse.json(item)
  }

  return [
    // --- Company settings -----------------------------------------------------------------
    http.get(`${API}/company`, () => HttpResponse.json(settings)),

    http.patch(`${API}/company`, async ({ request }) => {
      const denied = ownerOnly()
      if (denied) return denied
      const patch = (await request.json()) as Partial<CompanySettings>
      const errors: { field: string; message: string }[] = []
      patch.services?.forEach((service, index) => {
        if (!service.name.trim()) {
          errors.push({
            field: `body.services.${index}.name`,
            message: 'String should have at least 1 character',
          })
        }
      })
      for (const [day, blocks] of Object.entries(patch.opening_hours ?? {})) {
        const sorted = [...(blocks ?? [])].sort((a, b) => a.start.localeCompare(b.start))
        if (sorted.some((block, i) => i > 0 && block.start < sorted[i - 1]!.end)) {
          errors.push({
            field: `body.opening_hours.${day}`,
            message: 'Value error, Los bloques de un día no pueden cruzarse.',
          })
        }
      }
      if (errors.length) return problem(422, 'Hay campos con valores no válidos.', { errors })
      settings = {
        ...settings,
        ...patch,
        services: (patch.services ?? settings.services).map((service) => ({
          ...service,
          id: service.id ?? newId('service'),
        })),
      }
      return HttpResponse.json(settings)
    }),

    http.get(`${API}/company/faq-suggestions`, () => HttpResponse.json(suggestions)),

    http.post(`${API}/company/faq-suggestions/:id/dismiss`, ({ params }) => {
      if (!suggestions.some((item) => item.id === params.id)) {
        return problem(404, 'La sugerencia no existe.')
      }
      suggestions = suggestions.filter((item) => item.id !== params.id)
      return new HttpResponse(null, { status: 204 })
    }),

    http.post(`${API}/company/faqs`, async ({ request }) => {
      const { question, answer, suggestion_id } = (await request.json()) as {
        question: string
        answer: string
        suggestion_id?: string
      }
      settings = { ...settings, faqs: [...settings.faqs, { question, answer }] }
      suggestions = suggestions.filter((item) => item.id !== suggestion_id)
      return HttpResponse.json({ question, answer }, { status: 201 })
    }),

    // --- Appointments ---------------------------------------------------------------------
    http.get(`${API}/availability`, ({ request }) => {
      const params = new URL(request.url).searchParams
      const serviceId = params.get('service_id') ?? ''
      const date = params.get('date') ?? ''
      if (!settings.services.some((service) => service.id === serviceId)) {
        return problem(409, 'El servicio no existe.')
      }
      return HttpResponse.json({ service_id: serviceId, date, starts: freeStarts(serviceId, date) })
    }),

    http.get(`${API}/appointments`, ({ request }) => {
      const params = new URL(request.url).searchParams
      const from = Date.parse(params.get('from') ?? '')
      const to = Date.parse(params.get('to') ?? '')
      const items = appointments
        .filter((item) => Date.parse(item.starts_at) >= from && Date.parse(item.starts_at) < to)
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
      return HttpResponse.json(items)
    }),

    http.post(`${API}/appointments`, async ({ request }) => {
      const input = (await request.json()) as Pick<
        Appointment,
        'contact_id' | 'service_id' | 'starts_at'
      >
      const date = dayKey(new Date(input.starts_at), TZ)
      if (!freeStarts(input.service_id, date).includes(input.starts_at)) {
        return problem(409, 'Ese horario ya no está disponible.')
      }
      const user = sessionUser()!
      const created = appointment(
        newId('a'),
        [input.contact_id, 'Cliente'],
        input.service_id,
        input.starts_at,
        {
          created_by: 'staff',
          created_by_name: user.name,
        },
      )
      appointments.push(created)
      broadcast({ type: 'appointment.updated', appointment_id: created.id })
      return HttpResponse.json(created, { status: 201 })
    }),

    http.patch(`${API}/appointments/:id`, async ({ params, request }) => {
      const item = appointments.find((candidate) => candidate.id === params.id)
      if (!item) return problem(404, 'La cita no existe.')
      const { starts_at } = (await request.json()) as { starts_at: string }
      if (!freeStarts(item.service_id, dayKey(new Date(starts_at), TZ)).includes(starts_at)) {
        return problem(409, 'Ese horario ya no está disponible.')
      }
      const duration = Date.parse(item.ends_at) - Date.parse(item.starts_at)
      Object.assign(item, {
        starts_at,
        ends_at: new Date(Date.parse(starts_at) + duration).toISOString(),
        status: 'rescheduled',
      })
      return announce(item)
    }),

    http.delete(`${API}/appointments/:id`, ({ params }) => {
      const item = appointments.find((candidate) => candidate.id === params.id)
      if (!item) return problem(404, 'La cita no existe.')
      item.status = 'cancelled'
      broadcast({ type: 'appointment.updated', appointment_id: item.id })
      return new HttpResponse(null, { status: 204 })
    }),

    // --- Knowledge ------------------------------------------------------------------------
    http.get(`${API}/knowledge`, () =>
      HttpResponse.json({
        items: knowledge.toSorted((a, b) => b.created_at.localeCompare(a.created_at)),
        next_cursor: null,
      }),
    ),

    http.post(`${API}/knowledge`, async ({ request }) => {
      const { title, content } = (await request.json()) as { title: string; content: string }
      const created: KnowledgeEntry = {
        id: newId('k'),
        title,
        content,
        status: 'pending',
        chunk_count: 0,
        created_by: sessionUser()!.name,
        created_at: new Date().toISOString(),
      }
      knowledge.push(created)
      // As the worker would: splits and indexes it a moment later.
      setTimeout(() => {
        created.status = 'ready'
        created.chunk_count = Math.max(1, Math.ceil(content.length / 800))
      }, 1000)
      return HttpResponse.json(created, { status: 201 })
    }),

    http.delete(`${API}/knowledge/:id`, ({ params }) => {
      knowledge = knowledge.filter((item) => item.id !== params.id)
      return new HttpResponse(null, { status: 204 })
    }),

    // --- Team -----------------------------------------------------------------------------
    http.get(`${API}/team`, () => ownerOnly() ?? HttpResponse.json(team)),

    http.post(`${API}/team/invitations`, async ({ request }) => {
      const denied = ownerOnly()
      if (denied) return denied
      const input = (await request.json()) as Pick<Invitation, 'email' | 'name' | 'role'>
      if (team.members.some((member) => member.email === input.email.toLowerCase())) {
        return problem(409, 'Ese correo ya tiene una cuenta.')
      }
      const invitation: Invitation = {
        ...input,
        id: newId('i'),
        invited_by_name: sessionUser()!.name,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 72 * 3_600_000).toISOString(),
      }
      team.invitations.push(invitation)
      const link = `${window.location.origin}/invitacion#token=${INVITATION_TOKEN}`
      return HttpResponse.json({ invitation, link }, { status: 201 })
    }),

    http.delete(`${API}/team/invitations/:id`, ({ params }) => {
      const denied = ownerOnly()
      if (denied) return denied
      team.invitations = team.invitations.filter((item) => item.id !== params.id)
      return new HttpResponse(null, { status: 204 })
    }),

    http.patch(`${API}/team/members/:id`, async ({ params, request }) => {
      const denied = ownerOnly()
      if (denied) return denied
      const member = team.members.find((item) => item.id === params.id)
      if (!member) return problem(404, 'La persona no existe.')
      const patch = (await request.json()) as Partial<Pick<Member, 'role' | 'is_active'>>
      const next = { ...member, ...patch }
      const owners = team.members.map((item) => (item.id === member.id ? next : item))
      if (!owners.some((item) => item.role === 'owner' && item.is_active)) {
        return problem(409, 'El negocio necesita al menos un dueño activo.')
      }
      Object.assign(member, patch)
      return HttpResponse.json(member)
    }),

    // --- Usage ----------------------------------------------------------------------------
    http.get(`${API}/usage`, () => ownerOnly() ?? HttpResponse.json(usage)),

    // --- Simulator ------------------------------------------------------------------------
    http.get(`${API}/simulator/conversation`, () => {
      // As the worker would: the reply shows up a moment after the customer's message.
      const last = simulator.at(-1)
      if (last?.author === 'customer' && Date.parse(last.created_at) < Date.now() - 600) {
        simulator.push(simulatorReply(last.content))
      }
      return HttpResponse.json({
        conversation_id: simulator.length ? 'sim' : null,
        status: simulator.length ? 'bot' : null,
        messages: simulator,
      })
    }),

    http.post(`${API}/simulator/messages`, async ({ request }) => {
      const { content } = (await request.json()) as { content: string }
      simulator.push({
        id: newId('sim'),
        author: 'customer',
        content,
        created_at: new Date().toISOString(),
        delivery_status: null,
        trace: null,
      })
      return HttpResponse.json({ conversation_id: 'sim' }, { status: 201 })
    }),

    http.post(`${API}/simulator/reset`, () => {
      simulator = []
      return new HttpResponse(null, { status: 204 })
    }),
  ]
}

/** The assistant's answer in the simulator, with the detail the real API traces. */
function simulatorReply(question: string): SimulatorMessage {
  const asksPrice = /cuesta|precio|vale/i.test(question)
  return {
    id: newId('sim'),
    author: 'assistant',
    content: asksPrice
      ? 'La limpieza cuesta $120.000 y dura 60 minutos. ¿Quieres agendarla?'
      : 'Con gusto te ayudo. ¿Qué día te queda bien?',
    created_at: new Date().toISOString(),
    delivery_status: null,
    trace: {
      model: 'claude-haiku-5-5',
      steps: 2,
      tools: asksPrice ? [{ name: 'search_knowledge', input: { query: 'precio limpieza' } }] : [],
      handoff: null,
      sources: asksPrice ? [{ entry_id: 'k1', title: 'Servicios y precios' }] : [],
      input_tokens: 1820,
      output_tokens: 64,
      cache_read_tokens: 1500,
      embedding_tokens: asksPrice ? 12 : 0,
      cost_usd: 0.0002,
    },
  }
}
