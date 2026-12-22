import { DEMO } from '@/shared/demo'

/**
 * The simulator only exists outside production: the API does not even mount its routes.
 * On a deployed test environment, build with VITE_SIMULATOR=true to show it. The demo has it.
 */
export const SIMULATOR_ENABLED =
  import.meta.env.DEV || DEMO || import.meta.env.VITE_SIMULATOR === 'true'
