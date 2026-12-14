import type { Account, Transfer, Tx } from './types'

const r2 = (n: number) => Math.round(n * 100) / 100

/** balance = opening + income − expense (rows tagged with the account) + transfers in − transfers out.
 *  The real server computes this in SQL; the offline demo backend uses this function. */
export function computeBalances(accounts: Pick<Account, 'id'>[], opening: Record<string, number>, txs: Tx[], transfers: Transfer[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const a of accounts) out[a.id] = opening[a.id] ?? 0
  for (const t of txs) if (t.account && t.account.id in out) out[t.account.id] += t.kind === 'income' ? t.amount : -t.amount
  for (const t of transfers) { if (t.from in out) out[t.from] -= t.amount; if (t.to in out) out[t.to] += t.amount }
  for (const k of Object.keys(out)) out[k] = r2(out[k])
  return out
}
