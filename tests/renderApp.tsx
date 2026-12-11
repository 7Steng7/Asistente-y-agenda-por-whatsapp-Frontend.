import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/routes'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { startMockSession } from './mocks/handlers'

/** Renders the whole app at a path, optionally with a session already open. */
export function renderApp(path: string, { userId }: { userId?: string } = {}) {
  if (userId) startMockSession(userId)
  const queryClient = createQueryClient()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
  return { router, queryClient, user: userEvent.setup() }
}
