import type { AccountFull, Api, CategoryFull, DayView, MonthSummary, Tx } from './types'

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export function makeRealApi(baseUrl: string, getToken: () => Promise<string | null>): Api {
  async function call(path: string, init: RequestInit = {}): Promise<Response> {
    const token = await getToken()
    const res = await fetch(baseUrl.replace(/\/$/, '') + '/api/v1' + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
    })
    if (!res.ok) {
      const body = await res.json().catch(() => null)
      throw new ApiError(res.status, body?.message ?? 'มีบางอย่างผิดพลาด ลองใหม่อีกครั้งนะ')
    }
    return res
  }
  const json = async <T,>(path: string, init?: RequestInit) => (await call(path, init)).json() as Promise<T>
  // an older API build has no money fields on accounts: treat them as 0 rather than NaN
  const money = <T extends { openingBalance?: number; balance?: number }>(a: T) => ({ ...a, openingBalance: a.openingBalance ?? 0, balance: a.balance ?? 0 })
  // ... and no icon on categories: the default pictures are named after the key
  const withIcon = <T extends { key: string; icon?: string }>(c: T) => ({ ...c, icon: c.icon ?? c.key })
  const txIcon = (t: Tx): Tx => ({ ...t, category: withIcon(t.category) })
  const body = (v: unknown) => JSON.stringify(v)
  const qs = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams(); Object.entries(o).forEach(([k, v]) => v && p.set(k, v)); const s = p.toString(); return s ? '?' + s : ''
  }
  return {
    categories: async () => (await json<{ items: CategoryFull[] }>('/categories')).items.map(withIcon),
    createCategory: (d) => json('/categories', { method: 'POST', body: body(d) }),
    updateCategory: (id, p) => json(`/categories/${id}`, { method: 'PATCH', body: body(p) }),
    resetCategory: (id) => json(`/categories/${id}/reset`, { method: 'POST' }),
    deleteCategory: async (id, moveTo) => { await call(`/categories/${id}${qs({ moveTo })}`, { method: 'DELETE' }) },
    day: async (date) => { const d = await json<DayView>(`/days/${date}`); return { ...d, items: d.items.map(txIcon) } },
    summary: async (month) => { const s = await json<MonthSummary>(`/summary${qs({ month })}`); return { ...s, byCategory: s.byCategory.map((c) => ({ ...c, category: withIcon(c.category) })) } },
    transactions: async (q) => (await json<{ items: Tx[] }>(`/transactions${qs({ month: q.month, kind: q.kind || undefined, category: q.category, q: q.q })}`)).items.map(txIcon),
    createTx: (i) => json('/transactions', { method: 'POST', body: body(i) }),
    updateTx: (id, i) => json(`/transactions/${id}`, { method: 'PATCH', body: body(i) }),
    deleteTx: async (id) => { await call(`/transactions/${id}`, { method: 'DELETE' }) },
    accounts: async () => (await json<{ items: never[] }>('/accounts')).items.map(money),
    createAccount: async (i) => money(await json<AccountFull>('/accounts', { method: 'POST', body: body(i) })),
    updateAccount: async (id, p) => money(await json<AccountFull>(`/accounts/${id}`, { method: 'PATCH', body: body(p) })),
    deleteAccount: async (id) => { await call(`/accounts/${id}`, { method: 'DELETE' }) },
    transfers: async () => (await json<{ items: never[] }>('/transfers')).items,
    createTransfer: (i) => json('/transfers', { method: 'POST', body: body(i) }),
    deleteTransfer: async (id) => { await call(`/transfers/${id}`, { method: 'DELETE' }) },
    recurring: async () => (await json<{ items: never[] }>('/recurring')).items,
    createRule: (d) => json('/recurring', { method: 'POST', body: body(d) }),
    updateRule: (id, d) => json(`/recurring/${id}`, { method: 'PATCH', body: body(d) }),
    deleteRule: async (id) => { await call(`/recurring/${id}`, { method: 'DELETE' }) },
    chat: async (messages, context, onChunk, signal) => {
      const res = await call('/chat', { method: 'POST', body: body({ messages, context }), signal })
      if (!res.body) throw new ApiError(502, 'AI ไม่ตอบกลับ ลองใหม่อีกครั้งนะ')
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        const text = dec.decode(value, { stream: true })
        if (text) onChunk(text)
      }
    },
    me: () => json('/me'),
    updateMe: (p) => json('/me', { method: 'PATCH', body: body(p.monthlyBudget === null ? { ...p, monthlyBudget: undefined, clearBudget: true } : p) }),
    exportMonth: async (month) => {
      const res = await call(`/export${qs({ month })}`)
      return { blob: await res.blob(), filename: `mukky-money-${month}.xlsx` }
    },
  }
}
