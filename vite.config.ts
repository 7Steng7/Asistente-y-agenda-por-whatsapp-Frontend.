import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => {
  // From .env files or from the environment, e.g. the settings of the hosting. Tests never use it.
  const demo = mode !== 'test' && loadEnv(mode, process.cwd(), 'VITE_').VITE_DEMO === 'true'
  return {
    // GitHub Pages serves the demo under /<repository>/ (see .github/workflows/pages.yml).
    base: process.env.BASE_PATH ?? '/',
    plugins: [react(), tailwindcss()],
    // Always a constant, so the build of the connected version drops the demo code.
    define: { 'import.meta.env.VITE_DEMO': JSON.stringify(String(demo)) },
    // The only public file is the service worker of the demo.
    publicDir: demo ? 'tests/mocks/public' : false,
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      proxy: { '/api': { target: 'http://localhost:8000', ws: true } },
    },
    test: {
      environment: 'jsdom',
      include: ['tests/**/*.test.{ts,tsx}'],
      setupFiles: ['tests/setup.ts'],
    },
  }
})
