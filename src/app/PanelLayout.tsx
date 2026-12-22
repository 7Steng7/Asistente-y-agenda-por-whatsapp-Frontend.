import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuth, useSession } from '@/features/auth/authContext'
import { appointmentKeys } from '@/features/appointments/queries'
import { conversationKeys, useConversationCounts } from '@/features/conversations/queries'
import { usageKeys } from '@/features/usage/queries'
import { connectPanelSocket, type SocketStatus } from '@/shared/realtime/panelSocket'
import { SocketStatusContext } from '@/shared/realtime/socketStatus'
import { DemoNotice } from '@/shared/ui/DemoNotice'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { Logo } from '@/shared/ui/Logo'
import { SIMULATOR_ENABLED } from './features'
import { UsageBanner } from './UsageBanner'

const NAV_ITEMS = [
  { to: '/conversaciones', label: 'Conversaciones', ownerOnly: false },
  { to: '/citas', label: 'Citas', ownerOnly: false },
  { to: '/conocimiento', label: 'Base de conocimiento', ownerOnly: false },
  { to: '/configuracion', label: 'Configuración', ownerOnly: false },
  { to: '/equipo', label: 'Equipo', ownerOnly: true },
  { to: '/consumo', label: 'Consumo de IA', ownerOnly: true },
  ...(SIMULATOR_ENABLED ? [{ to: '/simulador', label: 'Simulador', ownerOnly: false }] : []),
]

function usePanelSocket(): SocketStatus {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<SocketStatus>('connecting')

  useEffect(
    () =>
      connectPanelSocket({
        onStatus: setStatus,
        // Events sent while offline were lost: everything that events keep fresh is read again.
        onReady: () => {
          for (const queryKey of [conversationKeys.all, appointmentKeys.all, usageKeys.all]) {
            void queryClient.invalidateQueries({ queryKey })
          }
        },
        onEvent: (event) => {
          if (event.type === 'appointment.updated') {
            void queryClient.invalidateQueries({ queryKey: appointmentKeys.all })
            // The customer profile shows the next appointment.
            void queryClient.invalidateQueries({ queryKey: conversationKeys.all })
            return
          }
          if (event.type === 'usage.warning' || event.type === 'usage.limit_reached') {
            void queryClient.invalidateQueries({ queryKey: usageKeys.all })
            return
          }
          void queryClient.invalidateQueries({ queryKey: conversationKeys.lists })
          void queryClient.invalidateQueries({ queryKey: conversationKeys.counts })
          void queryClient.invalidateQueries({
            queryKey: conversationKeys.one(event.conversation_id),
          })
        },
      }),
    [queryClient],
  )
  return status
}

export function PanelLayout() {
  const { user, company } = useSession()
  const { logout } = useAuth()
  const socketStatus = usePanelSocket()
  const counts = useConversationCounts()
  const logoutMutation = useMutation({ mutationFn: logout })
  const items = NAV_ITEMS.filter((item) => !item.ownerOnly || user.role === 'owner')

  return (
    <div className="flex h-dvh flex-col lg:flex-row">
      <aside className="flex shrink-0 flex-col gap-3 bg-sidebar px-3.5 pt-3 pb-2 lg:w-[220px] lg:gap-4 lg:py-6">
        <div className="flex items-center justify-between gap-4 px-2">
          <Logo />
          <span className="truncate text-sm text-muted lg:hidden">{company.name}</span>
        </div>
        <div className="hidden rounded-lg border border-line px-3 py-2.5 lg:block">
          <p className="text-xs tracking-wide text-muted uppercase">Negocio</p>
          <p className="text-sm font-semibold">{company.name}</p>
        </div>
        <nav aria-label="Principal" className="flex gap-1 overflow-x-auto p-0.5 lg:flex-col">
          {items.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm ${
                  isActive ? 'bg-selected font-semibold' : 'text-soft hover:bg-surface'
                }`
              }
            >
              {label}
              {to === '/conversaciones' && !!counts.data?.human && (
                <span className="rounded-full bg-warn px-2 text-xs leading-5 font-bold text-canvas">
                  {counts.data.human}
                  <span className="sr-only"> con una persona</span>
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-3 px-3 text-xs text-muted lg:mt-auto lg:block lg:space-y-2">
          <p className="truncate lg:whitespace-normal lg:wrap-anywhere">
            {user.role === 'owner' ? 'Dueño' : 'Recepción'} · {user.email}
          </p>
          <button
            type="button"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            className="shrink-0 py-1 text-soft underline"
          >
            Cerrar sesión
          </button>
          {logoutMutation.isError && <ErrorNotice error={logoutMutation.error} />}
        </div>
      </aside>
      <SocketStatusContext value={socketStatus}>
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          <DemoNotice />
          {user.role === 'owner' && <UsageBanner />}
          <Outlet />
        </main>
      </SocketStatusContext>
    </div>
  )
}
