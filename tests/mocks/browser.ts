import { setupWorker } from 'msw/browser'
import { handlers, receiveCustomerMessage } from './handlers'

export async function startMocks() {
  await setupWorker(...handlers).start({
    // Next to the app, also when it lives under a sub-path.
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    onUnhandledFrame: 'bypass',
  })
  // From the browser console: atiendeMock.receive('c1', 'Hola')
  Object.assign(window, { atiendeMock: { receive: receiveCustomerMessage } })
}
