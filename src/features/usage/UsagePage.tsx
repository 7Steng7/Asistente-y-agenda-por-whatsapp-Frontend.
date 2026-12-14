import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import {
  Card,
  cellClass,
  Page,
  PageHeader,
  StatTile,
  tableClass,
  theadClass,
} from '@/shared/ui/Page'
import type { UsageMonth } from './api'
import { useUsage } from './queries'

/** Same threshold as the API's warning (ADR 0024). */
const WARNING_PERCENT = 80

const LOCALE = 'es-CO'

export const formatUsd = (value: number) =>
  `USD ${value.toLocaleString(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const formatTokens = (value: number) =>
  value >= 1_000_000
    ? `${(value / 1_000_000).toLocaleString(LOCALE, { maximumFractionDigits: 1 })} M`
    : value.toLocaleString(LOCALE)

function formatMonth(month: string) {
  const text = new Intl.DateTimeFormat(LOCALE, {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${month}-15T12:00:00Z`))
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const STATUS_TEXT: Record<UsageMonth['status'], { text: string; className: string }> = {
  ok: { text: 'Dentro del presupuesto', className: 'text-muted' },
  warning: {
    text: `Pasaste el ${WARNING_PERCENT} % del presupuesto`,
    className: 'text-warn-text',
  },
  exhausted: {
    text: 'Presupuesto agotado: el asistente pasa todas las conversaciones a una persona',
    className: 'text-danger-text',
  },
}

export function UsagePage() {
  const usage = useUsage()

  if (!usage.data) {
    return (
      <Page>
        <PageHeader title="Consumo de IA" />
        {usage.isError ? (
          <ErrorNotice error={usage.error} onRetry={() => void usage.refetch()} />
        ) : (
          <p className="text-muted">Cargando…</p>
        )}
      </Page>
    )
  }

  const { current } = usage.data
  // The API's history includes the current month, already shown above.
  const history = usage.data.history.filter((month) => month.month !== current.month)
  const status = STATUS_TEXT[current.status]
  const width = Math.min(current.percent, 100)

  return (
    <Page>
      <PageHeader title="Consumo de IA" subtitle={formatMonth(current.month)} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Mensajes respondidos" value={current.replies.toLocaleString(LOCALE)} />
        <StatTile
          label="Tokens (entrada / salida)"
          value={
            <>
              {formatTokens(current.claude_input_tokens)}{' '}
              <span className="text-base font-normal whitespace-nowrap text-muted">
                / {formatTokens(current.claude_output_tokens)}
              </span>
            </>
          }
        />
        <StatTile label="Tokens de búsqueda" value={formatTokens(current.embedding_tokens)} />
        <StatTile
          label="Costo por respuesta"
          value={current.replies ? formatUsd(current.cost_usd / current.replies) : '—'}
        />
      </div>

      <Card
        title="Presupuesto del mes"
        actions={
          <p className="text-sm">
            <strong>{formatUsd(current.cost_usd)}</strong> de {formatUsd(current.budget_usd)}
          </p>
        }
      >
        <div
          role="progressbar"
          aria-label="Presupuesto usado"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={width}
          className="relative h-3 rounded-full bg-raised"
        >
          <div
            className={`h-full rounded-full ${
              current.status === 'exhausted'
                ? 'bg-danger-text'
                : current.status === 'warning'
                  ? 'bg-warn'
                  : 'bg-accent'
            }`}
            style={{ width: `${width}%` }}
          />
          <div
            aria-hidden="true"
            className="absolute -top-1 h-5 w-0.5 bg-warn"
            style={{ left: `${WARNING_PERCENT}%` }}
          />
        </div>
        <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm">
          <p className={status.className}>
            {current.percent} % usado · {status.text}
          </p>
          <p className="text-warn-text">
            Aviso al {WARNING_PERCENT} % · al 100 % el asistente pasa todo a una persona
          </p>
        </div>
      </Card>

      <Card title="Meses anteriores">
        {history.length === 0 ? (
          <p className="text-sm text-muted">Todavía no hay meses anteriores.</p>
        ) : (
          <div className="-mx-5 -mb-5 overflow-x-auto">
            <table className={tableClass}>
              <thead className={theadClass}>
                <tr>
                  <th className={cellClass}>Mes</th>
                  <th className={`${cellClass} text-right`}>Respuestas</th>
                  <th className={`${cellClass} text-right`}>Tokens</th>
                  <th className={`${cellClass} text-right`}>Costo</th>
                  <th className={`${cellClass} text-right`}>Del presupuesto</th>
                </tr>
              </thead>
              <tbody>
                {history.map((month) => (
                  <tr key={month.month} className="border-t border-line">
                    <td className={`${cellClass} font-semibold`}>{formatMonth(month.month)}</td>
                    <td className={`${cellClass} text-right`}>
                      {month.replies.toLocaleString(LOCALE)}
                    </td>
                    <td className={`${cellClass} text-right`}>
                      {formatTokens(
                        month.claude_input_tokens +
                          month.claude_output_tokens +
                          month.embedding_tokens,
                      )}
                    </td>
                    <td className={`${cellClass} text-right`}>{formatUsd(month.cost_usd)}</td>
                    <td className={`${cellClass} text-right`}>{month.percent} %</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  )
}
