import { useState, type FormEvent } from 'react'
import type { Role } from '@/features/auth/api'
import { useSession } from '@/features/auth/authContext'
import { formatDate } from '@/shared/lib/dates'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import {
  Card,
  cellClass,
  LinkButton,
  Page,
  PageHeader,
  tableClass,
  theadClass,
} from '@/shared/ui/Page'
import { SelectField, TextField } from '@/shared/ui/TextField'
import { useInvite, useRevokeInvitation, useTeam, useUpdateMember } from './queries'

const ROLE_LABELS: Record<Role, string> = { owner: 'Dueño', reception: 'Recepción' }

const PERMISSIONS: [string, boolean][] = [
  ['Ver y responder conversaciones, tomar y devolver traspasos', true],
  ['Crear, mover y cancelar citas', true],
  ['Agregar textos a la base de conocimiento', true],
  ['Responder o descartar preguntas sugeridas', true],
  ['Editar servicios, horarios y preguntas frecuentes', false],
  ['Ver el consumo de IA', false],
  ['Invitar, cambiar el rol o desactivar personas', false],
]

function InviteForm() {
  const invite = useInvite()
  const [link, setLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    invite.mutate(
      {
        email: String(data.get('email')).trim(),
        name: String(data.get('name')).trim(),
        role: data.get('role') as Role,
      },
      {
        onSuccess: (created) => {
          form.reset()
          setCopied(false)
          setLink(created.link)
        },
      },
    )
  }

  return (
    <Card title="Invitar a una persona">
      <form
        onSubmit={handleSubmit}
        className="grid items-end gap-4 md:grid-cols-[2fr_2fr_1fr_auto]"
      >
        <TextField label="Nombre" name="name" maxLength={100} required />
        <TextField
          label="Correo"
          name="email"
          type="email"
          placeholder="recepcion@negocio.com"
          required
        />
        <SelectField label="Rol" name="role" defaultValue="reception">
          <option value="reception">Recepción</option>
          <option value="owner">Dueño</option>
        </SelectField>
        <Button type="submit" disabled={invite.isPending}>
          Crear invitación
        </Button>
      </form>
      <p className="mt-3 text-sm text-muted">
        La invitación vence en 72 horas. La persona crea su propia contraseña.
      </p>
      {invite.isError && (
        <div className="mt-3">
          <ErrorNotice error={invite.error} />
        </div>
      )}
      {link && (
        <div role="status" className="mt-4 space-y-2 rounded-lg bg-accent-soft p-3.5 text-sm">
          <p className="font-semibold">
            Comparte este enlace con la persona. Solo se muestra esta vez.
          </p>
          <p className="font-mono text-xs wrap-anywhere">{link}</p>
          <Button
            variant="subtle"
            onClick={() => void navigator.clipboard?.writeText(link).then(() => setCopied(true))}
          >
            {copied ? 'Copiado' : 'Copiar enlace'}
          </Button>
        </div>
      )}
    </Card>
  )
}

export function TeamPage() {
  const { user, company } = useSession()
  const team = useTeam()
  const update = useUpdateMember()
  const revoke = useRevokeInvitation()

  return (
    <Page>
      <PageHeader
        title="Equipo"
        subtitle="Quién entra al panel de este negocio y qué puede hacer. Solo el dueño ve esta página."
      />
      <InviteForm />

      <Card title="Miembros">
        {team.isError && <ErrorNotice error={team.error} onRetry={() => void team.refetch()} />}
        {update.isError && <ErrorNotice error={update.error} />}
        {revoke.isError && <ErrorNotice error={revoke.error} />}
        {team.isPending && <p className="text-sm text-muted">Cargando…</p>}
        {team.data && (
          <div className="-mx-5 -mb-5 overflow-x-auto">
            <table className={tableClass}>
              <thead className={theadClass}>
                <tr>
                  <th className={cellClass}>Persona</th>
                  <th className={cellClass}>Rol</th>
                  <th className={cellClass}>Estado</th>
                  <th className={cellClass}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {team.data.members.map((member) => {
                  const otherRole: Role = member.role === 'owner' ? 'reception' : 'owner'
                  return (
                    <tr key={member.id} className="border-t border-line">
                      <td className={cellClass}>
                        <p className="font-semibold">{member.name}</p>
                        <p className="text-muted">{member.email}</p>
                      </td>
                      <td className={cellClass}>
                        <Badge tone={member.role === 'owner' ? 'accent' : 'neutral'}>
                          {ROLE_LABELS[member.role]}
                        </Badge>
                      </td>
                      <td className={cellClass}>{member.is_active ? 'Activa' : 'Desactivada'}</td>
                      <td className={cellClass}>
                        {member.id === user.id ? (
                          <span className="text-muted">Tú</span>
                        ) : (
                          <span className="whitespace-nowrap">
                            <LinkButton
                              aria-label={`Cambiar el rol de ${member.name}`}
                              disabled={update.isPending}
                              onClick={() => {
                                const question = `¿Cambiar a ${member.name} a ${ROLE_LABELS[otherRole]}?`
                                if (window.confirm(question)) {
                                  update.mutate({ id: member.id, role: otherRole })
                                }
                              }}
                            >
                              Hacer {ROLE_LABELS[otherRole].toLowerCase()}
                            </LinkButton>
                            {' · '}
                            <LinkButton
                              aria-label={`${member.is_active ? 'Desactivar' : 'Activar'} a ${member.name}`}
                              disabled={update.isPending}
                              onClick={() => {
                                const verb = member.is_active ? 'Desactivar' : 'Activar'
                                if (window.confirm(`¿${verb} a ${member.name}?`)) {
                                  update.mutate({ id: member.id, is_active: !member.is_active })
                                }
                              }}
                            >
                              {member.is_active ? 'Desactivar' : 'Activar'}
                            </LinkButton>
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {team.data.invitations.map((invitation) => (
                  <tr key={invitation.id} className="border-t border-line">
                    <td className={cellClass}>
                      <p className="font-semibold">{invitation.name}</p>
                      <p className="text-muted">
                        {invitation.email} · Invitada por {invitation.invited_by_name}
                      </p>
                    </td>
                    <td className={cellClass}>
                      <Badge tone="neutral">{ROLE_LABELS[invitation.role]}</Badge>
                    </td>
                    <td className={`${cellClass} text-warn-text`}>
                      Invitación pendiente · vence el{' '}
                      {formatDate(invitation.expires_at, company.timezone)}
                    </td>
                    <td className={cellClass}>
                      <LinkButton
                        aria-label={`Cancelar la invitación de ${invitation.email}`}
                        disabled={revoke.isPending}
                        onClick={() => revoke.mutate(invitation.id)}
                      >
                        Cancelar invitación
                      </LinkButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Qué puede hacer cada rol">
        <div className="-mx-5 -mb-5 overflow-x-auto">
          <table className={tableClass}>
            <thead className={theadClass}>
              <tr>
                <th className={cellClass}>Permiso</th>
                <th className={`${cellClass} text-center`}>Dueño</th>
                <th className={`${cellClass} text-center`}>Recepción</th>
              </tr>
            </thead>
            <tbody>
              {PERMISSIONS.map(([permission, reception]) => (
                <tr key={permission} className="border-t border-line">
                  <td className={cellClass}>{permission}</td>
                  <td className={`${cellClass} text-center font-semibold text-accent-text`}>Sí</td>
                  <td
                    className={`${cellClass} text-center ${reception ? 'font-semibold text-accent-text' : 'text-muted'}`}
                  >
                    {reception ? 'Sí' : 'No'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </Page>
  )
}
