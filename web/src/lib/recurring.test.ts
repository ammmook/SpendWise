import { describe, expect, it } from 'vitest'
import { nextDue } from './recurringDates'

describe('nextDue', () => {
  it('is later this month when the day has not come yet', () => expect(nextDue(20, '2026-12-14')).toBe('2026-12-20'))
  it('is today when today is the day', () => expect(nextDue(14, '2026-12-14')).toBe('2026-12-14'))
  it('rolls to next month when the day has passed', () => expect(nextDue(5, '2026-12-14')).toBe('2027-01-05'))
  it('uses the last day of a short month', () => {
    expect(nextDue(31, '2027-02-10')).toBe('2027-02-28')
    expect(nextDue(30, '2026-11-10')).toBe('2026-11-30')
  })
  it('knows leap years', () => expect(nextDue(31, '2028-02-10')).toBe('2028-02-29'))
  it('goes from 31 Jan past a missing day into the next short month', () => expect(nextDue(30, '2027-01-31')).toBe('2027-02-28'))
})
