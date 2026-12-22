import { DEMO } from '@/shared/demo'

export function DemoNotice() {
  if (!DEMO) return null
  return (
    <p role="note" className="bg-accent-soft px-4 py-2 text-center text-sm text-ink">
      Demo con datos de ejemplo. Los cambios se borran al recargar la página.
    </p>
  )
}
