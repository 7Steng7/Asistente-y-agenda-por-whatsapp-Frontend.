// The API sends UTC; everything is shown in the time zone of the business, not the browser's.
const LOCALE = 'es-CO'

/** "YYYY-MM-DD" of an instant in a time zone. */
export function dayKey(date: Date, timeZone: string) {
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

/** A "YYYY-MM-DD" key moved by whole days. Calendar math, no time zone involved. */
export function addDays(key: string, days: number) {
  const date = new Date(`${key}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Monday of the week of a "YYYY-MM-DD" key. */
export function weekStart(key: string) {
  const weekday = (new Date(`${key}T00:00:00Z`).getUTCDay() + 6) % 7
  return addDays(key, -weekday)
}

/** Minutes the time zone is ahead of UTC at that instant (negative in America). */
function offsetMinutes(instant: Date, timeZone: string) {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(instant)
    .find((part) => part.type === 'timeZoneName')?.value
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(name ?? '')
  if (!match) return 0
  const minutes = Number(match[2]) * 60 + Number(match[3])
  return match[1] === '-' ? -minutes : minutes
}

/** The instant of a local date and "HH:MM" in the time zone of the business. */
export function zonedInstant(key: string, time: string, timeZone: string) {
  const naive = Date.parse(`${key}T${time}:00Z`)
  // Twice, in case the guess lands on the other side of a daylight saving change.
  let instant = naive - offsetMinutes(new Date(naive), timeZone) * 60_000
  instant = naive - offsetMinutes(new Date(instant), timeZone) * 60_000
  return new Date(instant)
}

/** "mié 9" */
export function formatWeekday(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat(LOCALE, { timeZone, weekday: 'short', day: 'numeric' })
    .format(new Date(iso))
    .replace(',', '')
}

/** "7 al 13 de diciembre de 2026" for a week given by its Monday. */
export function formatWeekRange(monday: string) {
  const format = (key: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', ...options }).format(
      new Date(`${key}T12:00:00Z`),
    )
  const sunday = addDays(monday, 6)
  return `${format(monday, { day: 'numeric', month: 'long' })} al ${format(sunday, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`
}
