// Recurring entries (rent, Netflix, instalments …) — UI-only placeholder store (localStorage, per browser).
// TODO(backend): replace with a recurring_rules table + /recurring API; the server creates the real rows when the app is opened.
// Nothing creates transactions from these rules yet. Components only use useRecurring(), so the swap stays inside this file.
import { useSyncExternalStore } from 'react'
import { addMonths, daysInMonth } from './format'
import type { Kind } from './types'

export interface RecurringRule {
  id: string; kind: Kind; amount: number; title: string
  categoryId: string; accountId: string // '' = no account
  day: number // day of month, 1-31 (a short month uses its last day)
  active: boolean
}
export type RuleDraft = Omit<RecurringRule, 'id'>
export const MAX_RULES = 30

const KEY = 'mukky.recurring.v1'
const EMPTY: RecurringRule[] = []
let cache: RecurringRule[] | null = null
const subs = new Set<() => void>()
function read(): RecurringRule[] {
  if (cache) return cache
  try { const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (Array.isArray(raw)) { cache = raw; return cache } } catch { /* fall through */ }
  cache = EMPTY
  return cache
}
function write(next: RecurringRule[]) {
  cache = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* private mode */ }
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

export function useRecurring() {
  const rules = useSyncExternalStore(subscribe, read, () => EMPTY)
  return {
    rules,
    add(d: RuleDraft) { const l = read(); if (l.length >= MAX_RULES) return false; write([...l, { ...d, id: `rc-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` }]); return true },
    update(id: string, d: Partial<RuleDraft>) { write(read().map((r) => (r.id === id ? { ...r, ...d } : r))) },
    remove(id: string) { write(read().filter((r) => r.id !== id)) },
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

/** The next date (today included) this rule falls on. A day the month doesn't have (29-31) lands on the month's last day. */
export function nextDue(day: number, today: string): string {
  const month = today.slice(0, 7)
  const inMonth = (m: string) => `${m}-${pad(Math.min(day, daysInMonth(m)))}`
  const here = inMonth(month)
  return here >= today ? here : inMonth(addMonths(month, 1))
}
