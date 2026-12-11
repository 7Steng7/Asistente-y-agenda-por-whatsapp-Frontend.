import { Badge } from '@/shared/ui/Badge'
import type { Conversation } from './api'

const OUTCOMES = {
  appointment_created: ' · cita creada',
  appointment_cancelled: ' · cita cancelada',
}

export function StatusBadge({ conversation }: { conversation: Conversation }) {
  const { status, assigned_to, outcome } = conversation
  if (status === 'human') {
    return <Badge tone="warn">{assigned_to ? 'Persona atendiendo' : 'Requiere persona'}</Badge>
  }
  const suffix = outcome ? OUTCOMES[outcome] : ''
  return status === 'bot' ? (
    <Badge tone="accent">Asistente{suffix}</Badge>
  ) : (
    <Badge tone="neutral">Cerrada{suffix}</Badge>
  )
}
