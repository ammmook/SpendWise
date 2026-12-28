// Categories: the 12 defaults (which a user can rename or give another picture) plus the user's own.
// Everything is stored per user through the API (server DB, or the demo store offline).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '../components/Toast'
import { useAuth } from './auth'
import { ApiError } from './realApi'
import type { CategoryDraft, CategoryFull } from './types'

export const MAX_CUSTOM_CATEGORIES = 30
export const CATEGORIES_KEY = ['cats'] as const
const EMPTY: CategoryFull[] = []

/** The change functions reject when the server refuses; the toast has already told the user why. */
export function useCategories() {
  const { api } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const q = useQuery({ queryKey: CATEGORIES_KEY, queryFn: api.categories, staleTime: Infinity })
  const categories = q.data ?? EMPTY
  // entries, summaries and recurring rules show the category too
  const onSuccess = () => qc.invalidateQueries()

  const create = useMutation({ mutationFn: (d: CategoryDraft) => toast.track(api.createCategory(d), { loading: 'กำลังเพิ่มหมวด…', done: 'เพิ่มหมวดแล้ว' }), onSuccess })
  const patch = useMutation({
    mutationFn: ({ id, ...p }: { id: string; name?: string; icon?: string }) => toast.track(api.updateCategory(id, p), { loading: 'กำลังบันทึกหมวด…', done: 'บันทึกหมวดแล้ว' }),
    onSuccess,
  })
  const reset = useMutation({ mutationFn: (id: string) => toast.track(api.resetCategory(id), { loading: 'กำลังคืนค่าเดิม…', done: 'คืนค่าเดิมแล้ว' }), onSuccess })
  const del = useMutation({
    mutationFn: ({ id, moveTo }: { id: string; moveTo?: string }) => toast.track(
      api.deleteCategory(id, moveTo).then(() => true, (e) => {
        if (!moveTo && e instanceof ApiError && e.status === 409) return false
        throw e
      }),
      { loading: 'กำลังลบหมวด…', done: (gone) => (gone ? 'ลบหมวดแล้ว' : { tone: 'info', text: 'หมวดนี้ยังมีรายการอยู่ เลือกหมวดที่จะย้ายไปก่อนนะ' }) },
    ),
    onSuccess,
  })

  return {
    categories,
    loading: q.isPending,
    full: categories.filter((c) => c.custom).length >= MAX_CUSTOM_CATEGORIES,
    saving: create.isPending || patch.isPending || reset.isPending || del.isPending,
    add: (d: CategoryDraft) => create.mutateAsync(d),
    update: (id: string, p: { name?: string; icon?: string }) => patch.mutateAsync({ id, ...p }),
    reset: (id: string) => reset.mutateAsync(id),
    /** false = it still has entries: ask where they should go, then call again with moveTo. */
    remove: (id: string, moveTo?: string) => del.mutateAsync({ id, moveTo }),
  }
}
