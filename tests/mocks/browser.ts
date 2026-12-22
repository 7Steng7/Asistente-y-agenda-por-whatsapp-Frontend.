import { setupWorker } from 'msw/browser'
import { handlers, receiveCustomerMessage } from './handlers'

// Next to the app, also when it lives under a sub-path.
const WORKER_URL = `${import.meta.env.BASE_URL}mockServiceWorker.js`

export async function startMocks() {
  if (!(await serviceWorkerAvailable())) {
    // Some browsers refuse the Service Worker (embedded browsers, strict privacy settings).
    // Without it, MSW answers from inside the page instead, so the demo still works.
    Reflect.deleteProperty(Navigator.prototype, 'serviceWorker')
  }
  await setupWorker(...handlers).start({
    serviceWorker: { url: WORKER_URL },
    onUnhandledFrame: 'bypass',
  })
  // From the browser console: atiendeMock.receive('c1', 'Hola')
  Object.assign(window, { atiendeMock: { receive: receiveCustomerMessage } })
}

async function serviceWorkerAvailable() {
  if (!('serviceWorker' in navigator)) return false
  try {
    await navigator.serviceWorker.register(WORKER_URL)
    return true
  } catch {
    return false
  }
}
