/**
 * The simulator only exists outside production: the API does not even mount its routes.
 * On a deployed test environment, build with VITE_SIMULATOR=true to show it.
 */
export const SIMULATOR_ENABLED = import.meta.env.DEV || import.meta.env.VITE_SIMULATOR === 'true'
