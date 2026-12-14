// Transfers between accounts and per-account balances — both live on the server (GET/POST/DELETE /transfers, balance on /accounts).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useAccounts } from './accounts'
import { useToast } from '../components/Toast'
import { useAuth } from './auth'
import type { Transfer } from './types'

export type { Transfer }
const EMPTY: Transfer[] = []
export const TRANSFERS_KEY = ['transfers'] as const
const r2 = (n: number) => Math.round(n * 100) / 100

export function useLedger() {
  const { api } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const q = useQuery({ queryKey: TRANSFERS_KEY, queryFn: api.transfers, staleTime: 15_000 })
  const refresh = () => { qc.invalidateQueries({ queryKey: TRANSFERS_KEY }); qc.invalidateQueries({ queryKey: ['accounts'] }) } // balances move too
  const add = useMutation({ mutationFn: (t: Omit<Transfer, 'id'>) => toast.track(api.createTransfer(t), { loading: 'กำลังโอนเงิน…', done: 'โอนเงินแล้ว' }), onSettled: refresh })
  const del = useMutation({
    mutationFn: (id: string) => toast.track(api.deleteTransfer(id), { loading: 'กำลังลบการโอน…', done: 'ลบการโอนแล้ว' }),
    onMutate: (id) => { const prev = qc.getQueryData<Transfer[]>(TRANSFERS_KEY); qc.setQueryData<Transfer[]>(TRANSFERS_KEY, (l) => (l ?? EMPTY).filter((t) => t.id !== id)); return { prev } },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(TRANSFERS_KEY, ctx.prev),
    onSettled: refresh,
  })
  return {
    transfers: q.data ?? EMPTY,
    addTransfer: (t: Omit<Transfer, 'id'>) => add.mutate(t),
    removeTransfer: (id: string) => del.mutate(id),
  }
}

/** Balances per account, summed by the server. */
export function useAccountBalances(_enabled?: boolean) {
  const { accounts, loading } = useAccounts()
  const { transfers } = useLedger()
  const balances = useMemo(() => Object.fromEntries(accounts.map((a) => [a.id, a.balance])), [accounts])
  return { balances, total: r2(accounts.reduce((s, a) => s + a.balance, 0)), transfers, loading }
}
