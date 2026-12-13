import { Navigate, type RouteObject } from 'react-router'
import { AppointmentsPage } from '@/features/appointments/AppointmentsPage'
import { InvitationPage } from '@/features/auth/InvitationPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { SettingsPage } from '@/features/company/SettingsPage'
import { ConversationsPage } from '@/features/conversations/ConversationsPage'
import { KnowledgePage } from '@/features/knowledge/KnowledgePage'
import { SimulatorPage } from '@/features/simulator/SimulatorPage'
import { TeamPage } from '@/features/team/TeamPage'
import { UsagePage } from '@/features/usage/UsagePage'
import { SIMULATOR_ENABLED } from './features'
import { PanelLayout } from './PanelLayout'
import { RequireAuth, RequireRole } from './RequireAuth'

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  { path: '/invitacion', element: <InvitationPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <PanelLayout />,
        children: [
          { path: '/conversaciones/:conversationId?', element: <ConversationsPage /> },
          { path: '/citas', element: <AppointmentsPage /> },
          { path: '/conocimiento', element: <KnowledgePage /> },
          // Reception sees it read-only and can answer the suggested questions (ADR 0023).
          { path: '/configuracion', element: <SettingsPage /> },
          ...(SIMULATOR_ENABLED ? [{ path: '/simulador', element: <SimulatorPage /> }] : []),
          {
            element: <RequireRole role="owner" />,
            children: [
              { path: '/equipo', element: <TeamPage /> },
              { path: '/consumo', element: <UsagePage /> },
            ],
          },
          { path: '*', element: <Navigate to="/conversaciones" replace /> },
        ],
      },
    ],
  },
]
