// Mirror of server/internal/models/summary.go, used by the offline demo backend.
import { addDays, daysInMonth, parseISO } from './format'
import type { DayView, MonthSummary, Tx } from './types'

const r2 = (n: number) => Math.round(n * 100) / 100

export function computeSummary(month: string, txs: Tx[], today: string, budget: number | null): MonthSummary {
  const n = daysInMonth(month)
  const first = `${month}-01`, last = `${month}-${String(n).padStart(2, '0')}`
  const daysElapsed = today < first ? 0 : today > last ? n : Number(today.slice(8))
  const daily = Array.from({ length: n }, (_, i) => ({ date: `${month}-${String(i + 1).padStart(2, '0')}`, expense: 0, income: 0 }))
  const cats = new Map<string, { category: Tx['category']; total: number }>()
  let income = 0, expense = 0, savings = 0, tax = 0
  const inMonth = txs.filter((t) => t.date.startsWith(month))
  for (const t of inMonth) {
    tax += t.taxWithheld
    const d = daily[Number(t.date.slice(8)) - 1]
    if (t.kind === 'income') { income += t.amount; d.income += t.amount }
    else {
      expense += t.amount; d.expense += t.amount
      if (t.category.key === 'saving') savings += t.amount
      const c = cats.get(t.category.id) ?? { category: t.category, total: 0 }
      c.total += t.amount; cats.set(t.category.id, c)
    }
  }
  const byCategory = [...cats.values()]
    .sort((a, b) => b.total - a.total)
    .map((c) => ({ category: c.category, total: r2(c.total), percent: expense ? Math.round((c.total / expense) * 1000) / 10 : 0 }))
  return {
    month, empty: inMonth.length === 0,
    income: r2(income), expense: r2(expense), balance: r2(income - expense), savings: r2(savings), taxWithheld: r2(tax),
    spentPercent: income ? Math.round((expense / income) * 1000) / 10 : 0,
    avgPerDay: daysElapsed ? r2(expense / daysElapsed) : 0, daysElapsed, budget,
    byCategory, daily: daily.map((d) => ({ ...d, expense: r2(d.expense), income: r2(d.income) })),
  }
}

export function computeDay(date: string, today: string, all: Tx[]): DayView {
  const start = addDays(date, -parseISO(date).getUTCDay()) // Sunday first
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i)
    return { date: d, hasItems: all.some((t) => t.date === d), isToday: d === today }
  })
  const items = all.filter((t) => t.date === date).sort((a, b) => (a.id < b.id ? 1 : -1))
  const month = date.slice(0, 7)
  const monthTxs = all.filter((t) => t.date.startsWith(month))
  const income = monthTxs.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = monthTxs.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0)
  const food = monthTxs.filter((t) => t.kind === 'expense' && t.category.key === 'food' && t.date <= date).reduce((s, t) => s + t.amount, 0)
  return {
    date, items, week,
    spent: r2(items.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0)),
    income: r2(items.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0)),
    foodAvgPerDay: r2(food / Number(date.slice(8))),
    monthBalance: r2(income - expense),
  }
}
