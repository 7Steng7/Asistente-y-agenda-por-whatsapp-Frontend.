import { useSession } from '@/features/auth/authContext'
import { formatDate, formatTime } from '@/shared/lib/dates'
import type { ConversationDetail } from './api'

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

const headingClass = 'mb-1.5 text-xs tracking-wide text-muted uppercase'

export function CustomerProfile({ profile }: { profile: ConversationDetail['profile'] }) {
  const { timezone } = useSession().company
  const next = profile.next_appointment

  return (
    <aside
      aria-label="Ficha del cliente"
      className="hidden w-[260px] shrink-0 flex-col gap-6 overflow-y-auto border-l border-line bg-surface p-5 text-sm xl:flex"
    >
      <h2 className="text-base font-semibold">Ficha del cliente</h2>
      <section>
        <h3 className={headingClass}>Próxima cita</h3>
        <p className="rounded-lg border border-line px-3 py-2.5">
          {next
            ? `${next.service} · ${formatDate(next.starts_at, timezone)}, ${formatTime(next.starts_at, timezone)}`
            : 'Sin citas agendadas'}
        </p>
      </section>
      <section>
        <h3 className={headingClass}>Historial</h3>
        <p>
          {plural(profile.conversation_count, 'conversación', 'conversaciones')} ·{' '}
          {plural(profile.attended_appointment_count, 'cita atendida', 'citas atendidas')}
        </p>
      </section>
      <p className="mt-auto text-xs leading-relaxed text-muted">
        {profile.data_consent_at
          ? `Consentimiento de datos aceptado el ${formatDate(profile.data_consent_at, timezone)}`
          : 'Sin consentimiento de datos registrado'}{' '}
        · Retención: {profile.retention_days} días
      </p>
    </aside>
  )
}
