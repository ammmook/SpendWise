import { describe, expect, test } from 'vitest'
import { compact } from './MonthCalendar'

describe('compact', () => {
  test.each([[0, '0'], [999.4, '999'], [999.75, '1k'], [1000.4, '1k'], [1500, '1.5k'], [12000, '12k']])('formats %d as %s', (n, out) => {
    expect(compact(n)).toBe(out)
  })
})
