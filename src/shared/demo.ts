/**
 * True when the app was started or built with VITE_DEMO=true: it answers from sample data in
 * the browser and needs no API. Otherwise none of the demo code reaches the bundle.
 */
export const DEMO = import.meta.env.VITE_DEMO === 'true'

/** The accounts of the sample data. The demo takes any password. */
export const DEMO_OWNER_EMAIL = 'demo@atiende.app'
export const DEMO_RECEPTION_EMAIL = 'recepcion@ejemplo.com'
export const DEMO_PASSWORD = 'atiende-demo'
