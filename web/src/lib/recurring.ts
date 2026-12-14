// Recurring entries (rent, Netflix, instalments …) — stored per user through the API (/recurring).
// The server creates the real transactions when the app is opened (GET /me), so there is nothing to run here.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '../components/Toast'
import { useAuth } from './auth'
import type { RecurringRule, RuleDraft } from './types'

export type { RecurringRule, RuleDraft }
export { nextDue } from './recurringDates'
export const MAX_RULES = 30

const EMPTY: RecurringRule[] = []
export const RULES_KEY = ['recurring'] as const

export function useRecurring() {
  const { api } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const q = useQuery({ queryKey: RULES_KEY, queryFn: api.recurring, staleTime: 30_000 })
  const rules = q.data ?? EMPTY
  const refresh = () => qc.invalidateQueries({ queryKey: RULES_KEY })
  const create = useMutation({ mutationFn: (d: RuleDraft) => toast.track(api.createRule(d), { loading: 'กำลังเพิ่มรายการประจำ…', done: 'เพิ่มรายการประจำแล้ว' }), onSettled: refresh })
  const patch = useMutation({
    mutationFn: ({ id, d }: { id: string; d: RuleDraft }) => toast.track(api.updateRule(id, d), { loading: 'กำลังบันทึก…', done: 'บันทึกรายการประจำแล้ว' }),
    onSettled: refresh,
  })
  const del = useMutation({
    mutationFn: (id: string) => toast.track(api.deleteRule(id), { loading: 'กำลังลบรายการประจำ…', done: 'ลบรายการประจำแล้ว' }),
    onMutate: (id) => { const prev = qc.getQueryData<RecurringRule[]>(RULES_KEY); qc.setQueryData<RecurringRule[]>(RULES_KEY, (l) => (l ?? EMPTY).filter((r) => r.id !== id)); return { prev } },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(RULES_KEY, ctx.prev),
    onSettled: refresh,
  })
  return {
    rules,
    loading: q.isPending,
    add(d: RuleDraft) { if (rules.length >= MAX_RULES) return false; create.mutate(d); return true },
    update(id: string, d: Partial<RuleDraft>) {
      const cur = rules.find((r) => r.id === id)
      if (cur) patch.mutate({ id, d: { kind: cur.kind, amount: cur.amount, title: cur.title, categoryId: cur.categoryId, accountId: cur.accountId, day: cur.day, active: cur.active, ...d } })
    },
    remove(id: string) { del.mutate(id) },
  }
}
