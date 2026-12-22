import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/routes'
import '@/app/styles.css'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { DEMO } from '@/shared/demo'

// DEMO is a constant of the build, so the sample data is not part of the connected version.
if (DEMO) {
  const { startMocks } = await import('../tests/mocks/browser')
  await startMocks()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={createQueryClient()}>
      <AuthProvider>
        <RouterProvider router={createBrowserRouter(routes)} />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
