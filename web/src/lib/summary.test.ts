import { describe, expect, it } from 'vitest'
import { CATEGORIES } from './demoApi'
import { computeDay, computeSummary } from './summary'
import type { Tx } from './types'

// Re-create the demo seed without localStorage.
import './categoryArt'
const store: Record<string, string> = {}
;(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v }, removeItem: (k: string) => { delete store[k] },
  clear() {}, key: () => null, length: 0,
}

describe('demo seed reproduces the design numbers', async () => {
  const { demoApi } = await import('./demoApi')
  const all = await demoApi.transactions({ month: '2026-12' })

  it('month summary', () => {
    const s = computeSummary('2026-12', all as Tx[], '2026-12-09', null)
    expect(s.income).toBe(17720.39)
    expect(s.expense).toBe(14413.32)
    expect(s.balance).toBe(3307.07)
    expect(s.savings).toBe(2615)
    expect(s.taxWithheld).toBe(150)
    expect(s.spentPercent).toBe(81.3)
    expect(s.byCategory).toHaveLength(9)
  })
  it('day view for 9 Dec', () => {
    const d = computeDay('2026-12-09', '2026-12-12', all as Tx[])
    expect(d.spent).toBe(83)
    expect(d.income).toBe(30)
    expect(d.foodAvgPerDay).toBe(42.67)
    expect(d.week[0].date).toBe('2026-12-06')
    expect(d.week[6].isToday).toBe(true)
    expect(d.items).toHaveLength(5)
  })
  it('has 12 categories', () => expect(CATEGORIES).toHaveLength(12))
})
