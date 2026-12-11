import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/routes'
import '@/app/styles.css'
import { AuthProvider } from '@/features/auth/AuthProvider'

// DEV is false in builds, so the fake API is never part of the production bundle.
if (import.meta.env.DEV && import.meta.env.VITE_API_MOCKS === 'true') {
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
