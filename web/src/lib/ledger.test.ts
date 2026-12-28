// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { computeBalances } from './demoApi'
import type { Transfer, Tx } from './types'

const tx = (kind: 'income' | 'expense', amount: number, account: string | null): Tx => ({
  id: Math.random().toString(), kind, amount, title: '', date: '2026-12-01', category: { id: 'c', key: 'food', name: 'อาหาร', kind, icon: 'food' },
  account: account ? { id: account, name: account, tone: 'mint' } : null,
})
const tr = (from: string, to: string, amount: number): Transfer => ({ id: from + to, from, to, amount, date: '2026-12-01', note: '' })

describe('computeBalances', () => {
  const accs = [{ id: 'cash' }, { id: 'bank' }]

  it('adds opening balance, income and expenses per account', () => {
    const b = computeBalances(accs, { cash: 500, bank: 10000 }, [tx('income', 200, 'bank'), tx('expense', 120.5, 'cash'), tx('expense', 80, 'bank')], [])
    expect(b).toEqual({ cash: 379.5, bank: 10120 })
  })

  it('ignores rows without an account and rows of unknown accounts', () => {
    expect(computeBalances(accs, {}, [tx('expense', 50, null), tx('expense', 70, 'gone')], [])).toEqual({ cash: 0, bank: 0 })
  })

  it('moves money between accounts without changing the total', () => {
    const b = computeBalances(accs, { cash: 100, bank: 1000 }, [], [tr('bank', 'cash', 300)])
    expect(b).toEqual({ cash: 400, bank: 700 })
    expect(b.cash + b.bank).toBe(1100)
  })

  it('can go negative and stays rounded to satang', () => {
    expect(computeBalances(accs, {}, [tx('expense', 0.1, 'cash'), tx('expense', 0.2, 'cash')], []).cash).toBe(-0.3)
  })
})
