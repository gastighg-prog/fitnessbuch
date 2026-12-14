import { TIME_ZONE, type LocalDate, type Weekday } from './types.ts'

const fmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function toLocalDate(instant: Date): LocalDate {
  return fmt.format(instant)
}

function parse(d: LocalDate): Date {
  return new Date(`${d}T00:00:00Z`)
}

function format(d: Date): LocalDate {
  return d.toISOString().slice(0, 10)
}

export function addDays(d: LocalDate, n: number): LocalDate {
  const x = parse(d)
  x.setUTCDate(x.getUTCDate() + n)
  return format(x)
}

export function weekdayOf(d: LocalDate): Weekday {
  const js = parse(d).getUTCDay() // 0 = So
  return (js === 0 ? 7 : js) as Weekday
}

export function weekStart(d: LocalDate): LocalDate {
  return addDays(d, 1 - weekdayOf(d))
}

export function weekDays(start: LocalDate): LocalDate[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function isSameWeek(a: LocalDate, b: LocalDate): boolean {
  return weekStart(a) === weekStart(b)
}

export function monthOf(d: LocalDate): string {
  return d.slice(0, 7)
}

/** Erster und letzter Tag des Kalendermonats */
export function monthRange(d: LocalDate): [LocalDate, LocalDate] {
  const first = `${monthOf(d)}-01`
  const next = new Date(`${first}T00:00:00Z`)
  next.setUTCMonth(next.getUTCMonth() + 1)
  return [first, addDays(next.toISOString().slice(0, 10), -1)]
}
