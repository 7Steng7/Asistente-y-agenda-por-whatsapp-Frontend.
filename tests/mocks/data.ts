import type { Session } from '@/features/auth/api'
import type { ConversationDetail, Message } from '@/features/conversations/api'

// Fictional business and people, the same as in docs/mockups.

export const company: Session['company'] = {
  id: 't1',
  name: 'Clínica Dental Ejemplo',
  timezone: 'America/Bogota',
}

export const users: Session['user'][] = [
  { id: 'u1', name: 'Laura Méndez', email: 'demo@atiende.app', role: 'owner' },
  { id: 'u2', name: 'Camila Rojas', email: 'recepcion@ejemplo.com', role: 'reception' },
]

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

let nextId = 1

export function message(
  author: Message['author'],
  content: string,
  minutes = 0,
  extra: Partial<Message> = {},
): Message {
  return {
    id: `m${nextId++}`,
    author,
    author_name: null,
    content,
    created_at: minutesAgo(minutes),
    source: null,
    unanswered: false,
    delivery_status: author === 'human' || author === 'assistant' ? 'read' : null,
    ...extra,
  }
}

export interface MockConversation extends Omit<ConversationDetail, 'last_message'> {
  messages: Message[]
}

function conversation(
  id: string,
  name: string | null,
  phone: string,
  messages: Message[],
  extra: Partial<MockConversation> = {},
): MockConversation {
  return {
    id,
    contact: { id: `contact-${id}`, name, phone },
    status: 'bot',
    assigned_to: null,
    outcome: null,
    messages,
    profile: {
      customer_since: '2026-11-12T15:00:00Z',
      next_appointment: null,
      conversation_count: 1,
      attended_appointment_count: 0,
      data_consent_at: '2026-11-12T15:00:00Z',
      retention_days: 90,
    },
    ...extra,
  }
}

const DAY = 24 * 60

export function createConversations(): MockConversation[] {
  return [
    conversation(
      'c1',
      'Andrea Gómez',
      '+57 310 *** 2290',
      [
        message('customer', 'Hola, ¿cuánto cuesta el blanqueamiento?', 9),
        message(
          'assistant',
          '¡Hola Andrea! El blanqueamiento en consultorio cuesta $450.000 y dura 60 minutos. ¿Quieres que te muestre horarios disponibles?',
          9,
          { source: 'Servicios › Blanqueamiento' },
        ),
        message('customer', '¿Tienen financiación para el blanqueamiento?', 6),
        message(
          'assistant',
          'No tengo esa información. Te comunico con una persona del equipo, en un momento te responde.',
          6,
          { unanswered: true },
        ),
        message('system', 'Traspaso a persona · motivo: pregunta sin respuesta', 5),
        message(
          'human',
          'Hola Andrea, soy Laura. Sí, manejamos pago en 3 cuotas sin interés con tarjeta.',
          4,
          { author_name: 'Laura Méndez' },
        ),
      ],
      { status: 'human', assigned_to: { id: 'u1', name: 'Laura Méndez' } },
    ),
    conversation(
      'c2',
      null,
      '+57 300 *** 4512',
      [message('customer', 'Quiero hablar con alguien por una queja', 15)],
      { status: 'human' },
    ),
    conversation(
      'c3',
      'Carlos Ruiz',
      '+57 315 *** 7781',
      [
        message('customer', 'Quiero una limpieza el jueves a las 10', 50),
        message('assistant', 'Listo, quedó agendada su limpieza el jueves 10:00.', 48),
      ],
      { outcome: 'appointment_created' },
    ),
    conversation('c4', 'María Pérez', '+57 320 *** 1034', [
      message('customer', '¿Atienden los sábados?', DAY),
      message('assistant', 'Sí, los sábados de 8:00 a 13:00.', DAY, { source: 'Horarios › Sábado' }),
    ]),
    conversation(
      'c5',
      'Julián Torres',
      '+57 301 *** 5567',
      [message('customer', 'Gracias, cancelo la cita del martes.', DAY + 60)],
      { status: 'closed', outcome: 'appointment_cancelled' },
    ),
  ]
}
