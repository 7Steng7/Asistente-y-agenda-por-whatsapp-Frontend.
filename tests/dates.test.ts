import { describe, expect, it } from 'vitest'
import { formatDay, formatListTime, formatTime, weekStart, zonedInstant } from '@/shared/lib/dates'

const BOGOTA = 'America/Bogota'
// 22:00 on 9 December in Bogotá, already the 10th in UTC.
const now = new Date('2026-12-10T03:00:00Z')

it('shows times in the time zone of the business', () => {
  expect(formatTime('2026-12-10T02:05:00Z', BOGOTA)).toBe('21:05')
  expect(formatTime('2026-12-10T05:05:00Z', BOGOTA)).toBe('00:05')
})

it('decides the day with the time zone of the business, not UTC', () => {
  expect(formatDay('2026-12-09T13:00:00Z', BOGOTA, now)).toBe('Hoy')
  expect(formatDay('2026-12-09T04:59:00Z', BOGOTA, now)).toBe('Ayer')
  expect(formatDay('2026-12-07T15:00:00Z', BOGOTA, now)).toMatch(/7.*dic.*2026/)
})

it('shows the time only for today in lists', () => {
  expect(formatListTime('2026-12-09T15:42:00Z', BOGOTA, now)).toBe('10:42')
  expect(formatListTime('2026-12-08T15:42:00Z', BOGOTA, now)).toBe('Ayer')
})

describe('calendar helpers', () => {
  it('finds the Monday of a week', () => {
    expect(weekStart('2026-12-13')).toBe('2026-12-07')
    expect(weekStart('2026-12-07')).toBe('2026-12-07')
  })

  it('turns a local time of the business into an instant', () => {
    expect(zonedInstant('2026-12-10', '09:00', 'America/Bogota').toISOString()).toBe(
      '2026-12-10T14:00:00.000Z',
    )
    // Madrid changes to summer time on 2026-03-29.
    expect(zonedInstant('2026-03-30', '09:00', 'Europe/Madrid').toISOString()).toBe(
      '2026-03-30T07:00:00.000Z',
    )
  })
})
