import { setupWorker } from 'msw/browser'
import { handlers, receiveCustomerMessage } from './handlers'

export async function startMocks() {
  await setupWorker(...handlers).start({ onUnhandledFrame: 'bypass' })
  // From the browser console: atiendeMock.receive('c1', 'Hola')
  Object.assign(window, { atiendeMock: { receive: receiveCustomerMessage } })
}
