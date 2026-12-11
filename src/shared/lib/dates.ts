// The API sends UTC; everything is shown in the time zone of the business, not the browser's.
const LOCALE = 'es-CO'

function dayKey(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function daysAgo(date: Date, now: Date, timeZone: string) {
  return (Date.parse(dayKey(now, timeZone)) - Date.parse(dayKey(date, timeZone))) / 86_400_000
}

export function formatTime(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso))
}

export function formatDate(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso))
}

/** "Hoy", "Ayer" or the date. */
export function formatDay(iso: string, timeZone: string, now = new Date()) {
  const days = daysAgo(new Date(iso), now, timeZone)
  if (days === 0) return 'Hoy'
  if (days === 1) return 'Ayer'
  return formatDate(iso, timeZone)
}

/** Time for today, "Ayer" or the date for anything older. */
export function formatListTime(iso: string, timeZone: string, now = new Date()) {
  const day = formatDay(iso, timeZone, now)
  return day === 'Hoy' ? formatTime(iso, timeZone) : day
}
