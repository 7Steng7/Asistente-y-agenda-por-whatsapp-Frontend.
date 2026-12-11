import { Navigate, type RouteObject } from 'react-router'
import { LoginPage } from '@/features/auth/LoginPage'
import { ConversationsPage } from '@/features/conversations/ConversationsPage'
import { ComingSoonPage } from './ComingSoonPage'
import { PanelLayout } from './PanelLayout'
import { RequireAuth, RequireRole } from './RequireAuth'

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <PanelLayout />,
        children: [
          { path: '/conversaciones/:conversationId?', element: <ConversationsPage /> },
          { path: '/citas', element: <ComingSoonPage title="Citas" /> },
          {
            element: <RequireRole role="owner" />,
            children: [
              { path: '/configuracion', element: <ComingSoonPage title="Configuración" /> },
              { path: '/equipo', element: <ComingSoonPage title="Equipo" /> },
              { path: '/consumo', element: <ComingSoonPage title="Consumo de IA" /> },
            ],
          },
          { path: '*', element: <Navigate to="/conversaciones" replace /> },
        ],
      },
    ],
  },
]
