// "เทียบกับเดือนก่อน": expenses of days 1..N this month vs days 1..N of the month before (same span, so it stays fair mid-month).
import { addMonths, daysInMonth } from './format'
import type { Tx } from './types'

export interface CatChange { key: string; icon: string; name: string; cur: number; prev: number; diff: number; pct: number | null }
export interface MonthCompare { upto: number; cur: number; prev: number; diff: number; pct: number; changes: CatChange[] }

const r2 = (n: number) => Math.round(n * 100) / 100
const r1 = (n: number) => Math.round(n * 10) / 10

function expenseByCat(txs: Tx[], month: string, upto: number) {
  const m = new Map<string, { icon: string; name: string; total: number }>()
  for (const t of txs) {
    if (t.kind !== 'expense' || !t.date.startsWith(month) || Number(t.date.slice(8)) > upto) continue
    const c = m.get(t.category.key) ?? { icon: t.category.icon, name: t.category.name, total: 0 }
    c.total += t.amount; m.set(t.category.key, c)
  }
  return m
}

/** null when there is nothing to compare against (no spending last month in that span, or the month hasn't started). */
export function compareMonths(month: string, today: string, curTxs: Tx[], prevTxs: Tx[]): MonthCompare | null {
  const prevMonth = addMonths(month, -1)
  const thisMonth = today.slice(0, 7)
  if (month > thisMonth) return null
  const span = month === thisMonth ? Number(today.slice(8)) : daysInMonth(month)
  const upto = Math.min(span, daysInMonth(prevMonth))
  const cur = expenseByCat(curTxs, month, upto), prev = expenseByCat(prevTxs, prevMonth, upto)
  const sum = (m: Map<string, { total: number }>) => [...m.values()].reduce((s, c) => s + c.total, 0)
  const curTotal = r2(sum(cur)), prevTotal = r2(sum(prev))
  if (prevTotal <= 0) return null
  const keys = new Set([...cur.keys(), ...prev.keys()])
  const changes = [...keys].map((key): CatChange => {
    const c = cur.get(key)?.total ?? 0, p = prev.get(key)?.total ?? 0
    const { icon, name } = (cur.get(key) ?? prev.get(key))!
    return { key, icon, name, cur: r2(c), prev: r2(p), diff: r2(c - p), pct: p > 0 ? r1(((c - p) / p) * 100) : null }
  }).filter((c) => c.diff !== 0).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
  return { upto, cur: curTotal, prev: prevTotal, diff: r2(curTotal - prevTotal), pct: r1(((curTotal - prevTotal) / prevTotal) * 100), changes }
}
