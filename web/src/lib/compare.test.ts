import { describe, expect, it } from 'vitest'
import { compareMonths } from './compare'
import type { Tx } from './types'

let n = 0
const tx = (date: string, amount: number, key = 'food', kind: 'expense' | 'income' = 'expense'): Tx => ({
  id: String(++n), kind, amount, title: '', date, category: { id: key, key, name: key, kind, icon: key }, account: null,
})

describe('compareMonths', () => {
  const today = '2026-12-14'

  it('compares the same day span and ignores income', () => {
    const cur = [tx('2026-12-02', 120), tx('2026-12-10', 80, 'travel'), tx('2026-12-01', 5000, 'salary', 'income')]
    const prev = [tx('2026-11-03', 100), tx('2026-11-14', 50, 'travel'), tx('2026-11-20', 999)] // 20th is outside 1..14
    const c = compareMonths('2026-12', today, cur, prev)!
    expect(c.upto).toBe(14)
    expect(c.cur).toBe(200)
    expect(c.prev).toBe(150)
    expect(c.diff).toBe(50)
    expect(c.pct).toBe(33.3)
    expect(c.changes.map((x) => x.key)).toEqual(['travel', 'food'])
    expect(c.changes[1]).toMatchObject({ key: 'food', diff: 20, pct: 20 })
  })

  it('has no pct for a category that did not exist last month, and sorts by size of change', () => {
    const c = compareMonths('2026-12', today, [tx('2026-12-05', 500, 'shopping'), tx('2026-12-05', 10)], [tx('2026-11-05', 40)])!
    expect(c.changes[0]).toMatchObject({ key: 'shopping', prev: 0, pct: null })
    expect(c.changes[1]).toMatchObject({ key: 'food', diff: -30 })
  })

  it('returns null when last month has no spending in that span', () => {
    expect(compareMonths('2026-12', today, [tx('2026-12-02', 10)], [tx('2026-11-25', 10)])).toBeNull()
  })

  it('uses the whole month for a past month, capped by the shorter month', () => {
    const c = compareMonths('2026-03', today, [tx('2026-03-30', 100)], [tx('2026-02-28', 100)])!
    expect(c.upto).toBe(28) // Feb has 28 days, so March 29-31 are left out of both sides
    expect(c.cur).toBe(0)
    expect(c.prev).toBe(100)
  })

  it('returns null for a month in the future', () => {
    expect(compareMonths('2027-01', today, [], [tx('2026-12-02', 10)])).toBeNull()
  })
})
