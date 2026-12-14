import { toLocalDate, weekStart, weekDays, weekdayOf, isSameWeek, addDays } from './week.ts'

describe('toLocalDate (Europe/Berlin)', () => {
  test('spring DST night belongs to next Berlin day', () => {
    expect(toLocalDate(new Date('2026-03-28T23:30:00Z'))).toBe('2026-03-29')
  })
  test('autumn DST night', () => {
    expect(toLocalDate(new Date('2026-10-24T22:30:00Z'))).toBe('2026-10-25')
  })
  test('23:59 Berlin winter time stays same day', () => {
    expect(toLocalDate(new Date('2026-12-14T22:59:00Z'))).toBe('2026-12-14')
  })
  test('00:30 Berlin winter time is next day', () => {
    expect(toLocalDate(new Date('2026-12-14T23:30:00Z'))).toBe('2026-12-15')
  })
})

describe('weeks', () => {
  test('weekStart returns monday', () => {
    expect(weekStart('2026-12-20')).toBe('2026-12-14')
    expect(weekStart('2026-12-14')).toBe('2026-12-14')
    expect(weekStart('2026-03-29')).toBe('2026-03-23')
  })
  test('weekDays returns 7 days', () => {
    expect(weekDays('2026-12-28')).toEqual(['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03'])
  })
  test('weekdayOf', () => {
    expect(weekdayOf('2026-12-14')).toBe(1)
    expect(weekdayOf('2026-12-20')).toBe(7)
  })
  test('isSameWeek', () => {
    expect(isSameWeek('2026-12-20', '2026-12-21')).toBe(false)
    expect(isSameWeek('2026-12-14', '2026-12-20')).toBe(true)
  })
  test('addDays across DST', () => {
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
  })
})

test('monthRange', async () => {
  const { monthRange } = await import('./week.ts')
  expect(monthRange('2026-12-14')).toEqual(['2026-12-01', '2026-12-31'])
  expect(monthRange('2028-02-10')).toEqual(['2028-02-01', '2028-02-29'])
})
