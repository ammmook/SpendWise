// Accounts (เงินสด / ธนาคาร / e-wallet …) — stored per user through the API (server DB, or the demo store offline).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '../components/Toast'
import { useAuth } from './auth'
import type { AccountFull, Tone } from './types'

export type { Account, AccountFull, Tone } from './types'
export const TONES = ['yellow', 'mint', 'pink', 'sky', 'violet', 'orange'] as const satisfies readonly Tone[]
export const MAX_ACCOUNTS = 10

const EMPTY: AccountFull[] = []
export const ACCOUNTS_KEY = ['accounts'] as const

export function useAccounts() {
  const { api } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const q = useQuery({ queryKey: ACCOUNTS_KEY, queryFn: api.accounts, staleTime: 30_000 })
  const accounts = q.data ?? EMPTY
  const set = (fn: (l: AccountFull[]) => AccountFull[]) => qc.setQueryData<AccountFull[]>(ACCOUNTS_KEY, (l) => fn(l ?? EMPTY))
  const refresh = () => qc.invalidateQueries({ queryKey: ACCOUNTS_KEY })

  const create = useMutation({
    mutationFn: (name?: string) => toast.track(api.createAccount({ name: name?.trim() || `บัญชี ${accounts.length + 1}`, tone: TONES[accounts.length % TONES.length] }), { loading: 'กำลังเพิ่มบัญชี…', done: 'เพิ่มบัญชีแล้ว' }),
    onSuccess: (a) => set((l) => [...l, a]),
    onSettled: refresh,
  })
  const patch = useMutation({
    mutationFn: ({ id, ...p }: { id: string; name?: string; tone?: Tone; openingBalance?: number }) => toast.track(api.updateAccount(id, p), { loading: 'กำลังบันทึกบัญชี…', done: 'บันทึกบัญชีแล้ว' }),
    onMutate: ({ id, ...p }) => { // optimistic: the list reacts instantly, the server catches up
      const prev = qc.getQueryData<AccountFull[]>(ACCOUNTS_KEY)
      set((l) => l.map((a) => (a.id === id ? { ...a, ...p } : a)))
      return { prev }
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(ACCOUNTS_KEY, ctx.prev),
    onSettled: () => qc.invalidateQueries(), // transactions show the account name too
  })
  const del = useMutation({
    mutationFn: (id: string) => toast.track(api.deleteAccount(id), { loading: 'กำลังลบบัญชี…', done: 'ลบบัญชีแล้ว' }),
    onMutate: (id) => { const prev = qc.getQueryData<AccountFull[]>(ACCOUNTS_KEY); set((l) => l.filter((a) => a.id !== id)); return { prev } },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(ACCOUNTS_KEY, ctx.prev),
    onSettled: () => qc.invalidateQueries(),
  })

  return {
    accounts,
    loading: q.isPending,
    add: (name?: string) => { if (accounts.length < MAX_ACCOUNTS) create.mutate(name) },
    rename: (id: string, name: string) => patch.mutate({ id, name }),
    recolor: (id: string, tone: Tone) => patch.mutate({ id, tone }),
    /** one request for a name and/or colour change */
    update: (id: string, p: { name?: string; tone?: Tone; openingBalance?: number }) => patch.mutate({ id, ...p }),
    remove: (id: string) => del.mutate(id),
  }
}
