// Opening balances and transfers between accounts — UI-only placeholder store (localStorage, per browser).
// TODO(backend): replace with accounts.opening_balance + a transfers table (GET/POST/DELETE /transfers) and server-side balances.
// Components only use useLedger() / useAccountBalances(), so the swap stays inside this file.
import { useQueries } from '@tanstack/react-query'
import { useMemo, useSyncExternalStore } from 'react'
import { useAccounts } from './accounts'
import { useAuth } from './auth'
import { addMonths, todayISO } from './format'
import type { Account, Tx } from './types'

export interface Transfer { id: string; from: string; to: string; amount: number; date: string; note: string }
interface Data { opening: Record<string, number>; transfers: Transfer[] }

const KEY = 'mukky.ledger.v1'
const EMPTY: Data = { opening: {}, transfers: [] }
const r2 = (n: number) => Math.round(n * 100) / 100

let cache: Data | null = null
const subs = new Set<() => void>()
function read(): Data {
  if (cache) return cache
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (raw && typeof raw === 'object') { cache = { opening: raw.opening ?? {}, transfers: Array.isArray(raw.transfers) ? raw.transfers : [] }; return cache }
  } catch { /* fall through */ }
  cache = EMPTY
  return cache
}
function write(next: Data) {
  cache = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* private mode */ }
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

export function useLedger() {
  const data = useSyncExternalStore(subscribe, read, () => EMPTY)
  return {
    opening: data.opening,
    transfers: data.transfers,
    setOpening(id: string, amount: number) { const d = read(); write({ ...d, opening: { ...d.opening, [id]: r2(amount) } }) },
    addTransfer(t: Omit<Transfer, 'id'>) { const d = read(); write({ ...d, transfers: [{ ...t, id: `tr-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` }, ...d.transfers] }) },
    removeTransfer(id: string) { const d = read(); write({ ...d, transfers: d.transfers.filter((t) => t.id !== id) }) },
  }
}

/** balance = opening + income − expense (rows tagged with the account) + transfers in − transfers out */
export function computeBalances(accounts: Pick<Account, 'id'>[], opening: Record<string, number>, txs: Tx[], transfers: Transfer[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const a of accounts) out[a.id] = opening[a.id] ?? 0
  for (const t of txs) if (t.account && t.account.id in out) out[t.account.id] += t.kind === 'income' ? t.amount : -t.amount
  for (const t of transfers) { if (t.from in out) out[t.from] -= t.amount; if (t.to in out) out[t.to] += t.amount }
  for (const k of Object.keys(out)) out[k] = r2(out[k])
  return out
}

/** Balances per account. Until the server sums everything, this adds up the last 12 months of rows. */
export function useAccountBalances(enabled: boolean) {
  const { api } = useAuth()
  const { accounts } = useAccounts()
  const { opening, transfers } = useLedger()
  const months = useMemo(() => { const m = todayISO().slice(0, 7); return Array.from({ length: 12 }, (_, i) => addMonths(m, -i)) }, [])
  const results = useQueries({ queries: months.map((month) => ({ queryKey: ['bal-tx', month], queryFn: () => api.transactions({ month }), enabled, staleTime: 15_000 })) })
  const loading = enabled && results.some((r) => r.isPending)
  const txs = useMemo(() => results.flatMap((r) => r.data ?? []), [results]) // eslint-disable-line react-hooks/exhaustive-deps
  const alive = useMemo(() => new Set(accounts.map((a) => a.id)), [accounts])
  const liveTransfers = useMemo(() => transfers.filter((t) => alive.has(t.from) && alive.has(t.to)), [transfers, alive])
  const balances = useMemo(() => computeBalances(accounts, opening, txs, liveTransfers), [accounts, opening, txs, liveTransfers])
  return { balances, total: r2(Object.values(balances).reduce((s, v) => s + v, 0)), transfers: liveTransfers, loading }
}
