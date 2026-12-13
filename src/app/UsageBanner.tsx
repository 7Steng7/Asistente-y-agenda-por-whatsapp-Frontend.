import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useUsage } from '@/features/usage/queries'

const MESSAGES = {
  warning: 'Usaste más del 80 % del presupuesto de IA de este mes.',
  exhausted:
    'Se agotó el presupuesto de IA de este mes: el asistente pasa todas las conversaciones a una persona.',
}

/** For owners: the panel socket refreshes it when the API announces a threshold. */
export function UsageBanner() {
  const usage = useUsage()
  const { pathname } = useLocation()
  const [dismissed, setDismissed] = useState<string | null>(null)
  const current = usage.data?.current
  if (!current || current.status === 'ok' || pathname === '/consumo') return null
  // Dismissing hides this alert only: reaching the limit shows the next one.
  const key = `${current.month}:${current.status}`
  if (dismissed === key) return null

  const exhausted = current.status === 'exhausted'
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm lg:px-8 ${
        exhausted ? 'bg-danger-soft text-danger-text' : 'bg-warn-soft text-warn-text'
      }`}
    >
      <p>
        {MESSAGES[current.status]}{' '}
        <Link to="/consumo" className="font-semibold underline">
          Ver consumo
        </Link>
      </p>
      <button type="button" className="underline" onClick={() => setDismissed(key)}>
        Ocultar
      </button>
    </div>
  )
}
