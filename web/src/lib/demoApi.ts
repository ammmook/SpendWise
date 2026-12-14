// Offline demo backend: same contract as the Go API, persisted in localStorage.
import { CATEGORY_ART } from './categoryArt'
import { todayISO } from './format'
import { computeDay, computeSummary } from './summary'
import type { Account, Api, Category, Profile, Tone, Tx } from './types'

const KEY = 'mukky.demo.v1'
const ORDER = ['food', 'travel', 'shopping', 'family', 'trip', 'debt', 'saving', 'subscription', 'other', 'salary', 'side', 'owed']
export const CATEGORIES: Category[] = ORDER.map((key) => ({
  id: `cat-${key}`, key, name: CATEGORY_ART[key].name, kind: ['salary', 'side', 'owed'].includes(key) ? 'income' : 'expense',
}))
const cat = (key: string) => CATEGORIES.find((c) => c.key === key)!

const MAX_ACCOUNTS = 10
const TONES: Tone[] = ['yellow', 'mint', 'pink', 'sky', 'violet', 'orange']
const DEFAULT_ACCOUNTS: Account[] = [
  { id: 'acc-cash', name: 'เงินสด', tone: 'yellow' },
  { id: 'acc-bank', name: 'บัญชีธนาคาร', tone: 'mint' },
]
interface Store { txs: Tx[]; seq: number; accounts: Account[]; profile: Omit<Profile, 'stats'> }

type Seed = [string, string, number, string, number?] // date, categoryKey, amount, title, tax
const SEED: Seed[] = [
  ['2026-12-01', 'salary', 16900, 'เงินเดือน', 150], ['2026-12-04', 'owed', 715.39, 'พี่ใหม่คืนเงิน'],
  ['2026-12-07', 'side', 75, 'ค่าข่าวจากพี'], ['2026-12-09', 'side', 30, 'พี่เมย์เลี้ยงน้ำ'],
  ['2026-12-01', 'shopping', 790.32, 'ของใช้เข้าบ้าน'], ['2026-12-02', 'debt', 8000, 'ผ่อนบัตรเครดิต'],
  ['2026-12-02', 'food', 50, 'ก๋วยเตี๋ยว'], ['2026-12-03', 'saving', 2615, 'ออมเข้าบัญชี'],
  ['2026-12-04', 'family', 1500, 'ให้แม่'], ['2026-12-05', 'subscription', 419, 'Netflix + Spotify'],
  ['2026-12-05', 'trip', 300, 'ค่าที่พักทริปเขาใหญ่'], ['2026-12-06', 'travel', 120, 'ค่ารถไฟฟ้า'],
  ['2026-12-07', 'food', 70, 'ข้าวมันไก่'], ['2026-12-07', 'food', 55, 'กาแฟ'], ['2026-12-07', 'food', 39, 'ข้าวเหนียวหมูปิ้ง'],
  ['2026-12-08', 'food', 62, 'ข้าวกะเพรา'], ['2026-12-08', 'food', 45, 'ชาเย็น'], ['2026-12-08', 'travel', 85, 'ค่าวิน'],
  ['2026-12-08', 'other', 180, 'ค่าซักผ้า'], ['2026-12-09', 'food', 25, 'ไก่ทอด'], ['2026-12-09', 'food', 28, 'ชานมไข่มุก'],
  ['2026-12-09', 'travel', 20, 'ค่าวินมอไซค์'], ['2026-12-09', 'food', 10, 'ขนมปัง'],
]

function seedStore(): Store {
  const txs: Tx[] = SEED.map(([date, key, amount, title, tax], i) => ({
    id: `t${String(i + 1).padStart(6, '0')}`, kind: cat(key).kind, amount, title, taxWithheld: tax ?? 0, date, category: cat(key), account: null,
  }))
  return { txs, seq: txs.length, accounts: DEFAULT_ACCOUNTS.map((a) => ({ ...a })), profile: { id: 'demo', displayName: 'มุกกี้', email: 'mukky@example.com', monthlyBudget: null, salary: null, dailyReminder: false } }
}
const load = (): Store => {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const s = JSON.parse(raw) as Store; return { ...s, accounts: s.accounts ?? DEFAULT_ACCOUNTS.map((a) => ({ ...a })) } } // older saves had no accounts
  } catch { /* corrupt → reseed */ }
  const s = seedStore(); localStorage.setItem(KEY, JSON.stringify(s)); return s
}
const save = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s))
const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 120)) // feel like a network hop
const fail = (message: string): never => { throw new Error(message) }
/** '' / undefined → no account; an unknown id is rejected like the server does. */
const accountOf = (s: Store, id?: string): Account | null => (id ? s.accounts.find((a) => a.id === id) ?? fail('ข้อมูลไม่ครบหรือไม่ถูกต้อง') : null)
/** Transactions keep the account id; name/tone are looked up so renames show everywhere. */
const view = (s: Store, t: Tx): Tx => ({ ...t, account: (t.account && s.accounts.find((a) => a.id === t.account!.id)) || null })

export const demoApi: Api = {
  categories: () => wait(CATEGORIES),
  day: (date) => { const s = load(); return wait(computeDay(date, todayISO(), s.txs.map((t) => view(s, t)))) },
  summary: (month) => { const s = load(); return wait(computeSummary(month, s.txs, todayISO(), s.profile.monthlyBudget)) },
  transactions: ({ month, kind, category, q }) => {
    const needle = (q ?? '').trim().toLowerCase()
    const st = load()
    const out = st.txs.map((t) => view(st, t))
      .filter((t) => t.date.startsWith(month) && (!kind || t.kind === kind) && (!category || t.category.id === category) &&
        (!needle || t.title.toLowerCase().includes(needle) || t.category.name.toLowerCase().includes(needle)))
      .sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1))
    return wait(out)
  },
  createTx: async (i) => {
    const s = load(); const c = CATEGORIES.find((x) => x.id === i.categoryId)
    if (!c || c.kind !== i.kind || !(i.amount > 0)) fail('ข้อมูลไม่ครบหรือไม่ถูกต้อง')
    const t: Tx = { id: `t${String(++s.seq).padStart(6, '0')}`, kind: i.kind, amount: i.amount, title: i.title.trim(), taxWithheld: i.taxWithheld ?? 0, date: i.date, category: c!, account: accountOf(s, i.accountId) }
    s.txs.push(t); save(s); return wait(view(s, t))
  },
  updateTx: async (id, i) => {
    const s = load(); const idx = s.txs.findIndex((t) => t.id === id); const c = CATEGORIES.find((x) => x.id === i.categoryId)
    if (idx < 0) fail('ไม่พบรายการนี้')
    if (!c || c.kind !== i.kind || !(i.amount > 0)) fail('ข้อมูลไม่ครบหรือไม่ถูกต้อง')
    s.txs[idx] = { ...s.txs[idx], kind: i.kind, amount: i.amount, title: i.title.trim(), date: i.date, category: c!, taxWithheld: i.taxWithheld ?? s.txs[idx].taxWithheld, account: accountOf(s, i.accountId) }
    save(s); return wait(view(s, s.txs[idx]))
  },
  deleteTx: (id) => { const s = load(); s.txs = s.txs.filter((t) => t.id !== id); save(s); return wait(undefined) },
  accounts: () => wait(load().accounts),
  createAccount: async (i) => {
    const s = load(); const name = i.name.trim()
    if (!name || name.length > 24 || s.accounts.length >= MAX_ACCOUNTS) fail('ข้อมูลไม่ครบหรือไม่ถูกต้อง')
    const a: Account = { id: `acc-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name, tone: i.tone ?? TONES[s.accounts.length % TONES.length] }
    s.accounts.push(a); save(s); return wait(a)
  },
  updateAccount: async (id, p) => {
    const s = load(); const idx = s.accounts.findIndex((a) => a.id === id)
    if (idx < 0) fail('ไม่พบรายการนี้')
    const name = p.name === undefined ? s.accounts[idx].name : p.name.trim()
    if (!name || name.length > 24) fail('ข้อมูลไม่ครบหรือไม่ถูกต้อง')
    s.accounts[idx] = { ...s.accounts[idx], name, tone: p.tone ?? s.accounts[idx].tone }
    save(s); return wait(s.accounts[idx])
  },
  deleteAccount: async (id) => {
    const s = load(); s.accounts = s.accounts.filter((a) => a.id !== id)
    s.txs = s.txs.map((t) => (t.account?.id === id ? { ...t, account: null } : t)) // history stays, like ON DELETE SET NULL
    save(s); return wait(undefined)
  },
  me: () => {
    const s = load(); const month = todayISO().slice(0, 7)
    const mine = s.txs.filter((t) => t.date.startsWith(month))
    return wait({ ...s.profile, salary: s.profile.salary ?? null, stats: { transactionsThisMonth: mine.length, daysRecorded: new Set(mine.map((t) => t.date)).size } })
  },
  updateMe: (p) => { const s = load(); s.profile = { ...s.profile, ...p } as Store['profile']; save(s); return wait(s.profile) },
  exportMonth: async (month) => {
    const rows = load().txs.filter((t) => t.date.startsWith(month)).sort((a, b) => (a.date < b.date ? -1 : 1))
    const csv = '﻿วันที่,ประเภท,หมวดหมู่,ชื่อรายการ,จำนวนเงิน\n' + rows.map((t) =>
      [t.date, t.kind === 'income' ? 'รายรับ' : 'รายจ่าย', t.category.name, `"${t.title.replace(/"/g, '""')}"`, t.kind === 'income' ? t.amount : -t.amount].join(',')).join('\n')
    return { blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename: `mukky-money-${month}.csv` }
  },
}

/** Demo-only sign-in registry. */
const USERS = 'mukky.demo.users'
export const demoUsers = {
  list: (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(USERS) ?? '{}') } catch { return {} } },
  exists(email: string) { return email.toLowerCase() === 'mukky@example.com' || email.toLowerCase() in this.list() },
  add(email: string, pw: string) { const u = this.list(); u[email.toLowerCase()] = pw; localStorage.setItem(USERS, JSON.stringify(u)) },
  check(email: string, pw: string) {
    const u: Record<string, string> = { 'mukky@example.com': 'mukky1234', ...this.list() }
    return u[email.toLowerCase()] === pw
  },
}
export const resetDemo = () => { localStorage.removeItem(KEY) }
