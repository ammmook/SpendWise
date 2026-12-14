// Accounts (เงินสด / ธนาคาร / e-wallet …) — UI-only placeholder store.
// TODO(backend): replace the localStorage store with api.accounts() / createAccount / renameAccount / deleteAccount,
// and send `accountId` with TxInput. Components only depend on useAccounts(), so the swap stays inside this file.
import { useSyncExternalStore } from 'react'

export interface Account { id: string; name: string; tone: Tone }
export const TONES = ['yellow', 'mint', 'pink', 'sky', 'violet', 'orange'] as const
export type Tone = (typeof TONES)[number]
export const MAX_ACCOUNTS = 10

const KEY = 'mukky.accounts.v1'
const DEFAULTS: Account[] = [
  { id: 'acc-cash', name: 'เงินสด', tone: 'yellow' },
  { id: 'acc-bank', name: 'บัญชีธนาคาร', tone: 'mint' },
]

let cache: Account[] | null = null
const subs = new Set<() => void>()

function read(): Account[] {
  if (cache) return cache
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (Array.isArray(raw)) { cache = raw as Account[]; return cache }
  } catch { /* fall through to defaults */ }
  cache = DEFAULTS
  return cache
}
function write(next: Account[]) {
  cache = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* private mode */ }
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

export function useAccounts() {
  const accounts = useSyncExternalStore(subscribe, read, () => DEFAULTS)
  return {
    accounts,
    add(name?: string) {
      const list = read()
      if (list.length >= MAX_ACCOUNTS) return null
      const a: Account = { id: `acc-${Date.now().toString(36)}`, name: name?.trim() || `บัญชี ${list.length + 1}`, tone: TONES[list.length % TONES.length] }
      write([...list, a])
      return a
    },
    rename(id: string, name: string) { write(read().map((a) => (a.id === id ? { ...a, name } : a))) },
    recolor(id: string, tone: Tone) { write(read().map((a) => (a.id === id ? { ...a, tone } : a))) },
    remove(id: string) { write(read().filter((a) => a.id !== id)) },
  }
}
