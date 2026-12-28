// Offline demo backend: same contract as the Go API, persisted in localStorage.
import { CATEGORY_ART } from './categoryArt'
import { todayISO } from './format'
import { ApiError } from './realApi'
import { dueDates, nextDue } from './recurringDates'
import { computeDay, computeSummary } from './summary'
import type { Account, AccountFull, Api, Category, CategoryFull, Kind, Profile, RecurringRule, RuleDraft, Tone, Transfer, Tx } from './types'

/** balance = opening + income − expense (rows tagged with the account) + transfers in − transfers out.
 *  The real server computes this in SQL. */
export function computeBalances(accounts: Pick<Account, 'id'>[], opening: Record<string, number>, txs: Tx[], transfers: Transfer[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const a of accounts) out[a.id] = opening[a.id] ?? 0
  for (const t of txs) if (t.account && t.account.id in out) out[t.account.id] += t.kind === 'income' ? t.amount : -t.amount
  for (const t of transfers) { if (t.from in out) out[t.from] -= t.amount; if (t.to in out) out[t.to] += t.amount }
  for (const k of Object.keys(out)) out[k] = r2(out[k])
  return out
}

const KEY = 'mukky.demo.v1'
const ORDER = ['food', 'travel', 'shopping', 'family', 'trip', 'debt', 'saving', 'subscription', 'other', 'salary', 'side', 'owed']
export const CATEGORIES: Category[] = ORDER.map((key) => ({
  id: `cat-${key}`, key, icon: key, name: CATEGORY_ART[key].name, kind: ['salary', 'side', 'owed'].includes(key) ? 'income' : 'expense',
}))
const cat = (key: string) => CATEGORIES.find((c) => c.key === key)!

const MAX_ACCOUNTS = 10
const TONES: Tone[] = ['yellow', 'mint', 'pink', 'sky', 'violet', 'orange']
const DEFAULT_ACCOUNTS: Account[] = [
  { id: 'acc-cash', name: 'เงินสด', tone: 'yellow' },
  { id: 'acc-bank', name: 'บัญชีธนาคาร', tone: 'mint' },
]
const MAX_RULES = 30
const MAX_CUSTOM_CATEGORIES = 30
interface Store {
  txs: Tx[]; seq: number; accounts: Account[]; profile: Omit<Profile, 'stats'>
  opening: Record<string, number>; transfers: Transfer[]; rules: RecurringRule[]
  ownCats: Category[]; catEdits: Record<string, { name?: string; icon?: string }> // edits to the defaults, by category id
}

type Seed = [string, string, number, string] // date, categoryKey, amount, title
const SEED: Seed[] = [
  ['2026-12-01', 'salary', 16900, 'เงินเดือน'], ['2026-12-04', 'owed', 715.39, 'พี่ใหม่คืนเงิน'],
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
  const txs: Tx[] = SEED.map(([date, key, amount, title], i) => ({
    id: `t${String(i + 1).padStart(6, '0')}`, kind: cat(key).kind, amount, title, date, category: cat(key), account: null,
  }))
  return { txs, seq: txs.length, accounts: DEFAULT_ACCOUNTS.map((a) => ({ ...a })), opening: {}, transfers: [], rules: [], ownCats: [], catEdits: {}, profile: { id: 'demo', displayName: 'มุกกี้', email: 'mukky@example.com', monthlyBudget: null, salary: null } }
}
const load = (): Store => {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const s = JSON.parse(raw) as Store; return { ...s, accounts: s.accounts ?? DEFAULT_ACCOUNTS.map((a) => ({ ...a })), opening: s.opening ?? {}, transfers: s.transfers ?? [], rules: s.rules ?? [], ownCats: s.ownCats ?? [], catEdits: s.catEdits ?? {} } } // older saves lacked these
  } catch { /* corrupt → reseed */ }
  const s = seedStore(); localStorage.setItem(KEY, JSON.stringify(s)); return s
}
const save = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s))
const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 120)) // feel like a network hop
const fail = (message: string): never => { throw new Error(message) }
/** '' / undefined → no account; an unknown id is rejected like the server does. */
const accountOf = (s: Store, id?: string): Account | null => (id ? s.accounts.find((a) => a.id === id) ?? fail('ข้อมูลไม่ครบหรือไม่ถูกต้อง') : null)
/** The defaults with the user's changes, then the user's own, expenses first: the order the server uses. */
const catsOf = (s: Store): CategoryFull[] => {
  const all = [...CATEGORIES.map((c) => ({ ...c, ...s.catEdits[c.id], custom: false, edited: c.id in s.catEdits })), ...s.ownCats.map((c) => ({ ...c, custom: true, edited: false }))]
  return [...all.filter((c) => c.kind === 'expense'), ...all.filter((c) => c.kind === 'income')]
}
const plain = ({ id, key, name, kind, icon }: Category): Category => ({ id, key, name, kind, icon })
const catOf = (s: Store, id: string) => catsOf(s).find((c) => c.id === id)
/** Transactions keep the account and category ids; names and pictures are looked up so changes show everywhere. */
const view = (s: Store, t: Tx): Tx => ({ ...t, category: plain(catOf(s, t.category.id) ?? t.category), account: (t.account && s.accounts.find((a) => a.id === t.account!.id)) || null })

const r2 = (n: number) => Math.round(n * 100) / 100
const full = (s: Store, a: Account): AccountFull => ({ ...a, openingBalance: s.opening[a.id] ?? 0, balance: computeBalances(s.accounts, s.opening, s.txs, s.transfers)[a.id] ?? 0 })
const BAD = 'ข้อมูลไม่ครบหรือไม่ถูกต้อง'
/** Same rules as the server; id '' = a new category. */
function checkCat(s: Store, id: string, kind: Kind, rawName: string, icon: string) {
  const name = rawName.trim(), n = [...name].length
  if (n < 1 || n > 24 || !/^[a-z0-9-]{1,32}$/.test(icon) || (kind !== 'expense' && kind !== 'income')) fail(BAD)
  if (catsOf(s).some((c) => c.id !== id && c.kind === kind && c.name.toLowerCase() === name.toLowerCase())) throw new ApiError(409, 'มีหมวดชื่อนี้อยู่แล้ว')
  return name
}
const quote = (v: string) => `"${v.replace(/"/g, '""')}"` // names and titles may hold commas
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function checkRule(s: Store, d: RuleDraft) {
  const c = catOf(s, d.categoryId)
  if (!c || c.kind !== d.kind || !(d.amount > 0) || !Number.isInteger(d.day) || d.day < 1 || d.day > 31 || d.title.trim().length > 80) fail(BAD)
  if (d.accountId && !s.accounts.some((a) => a.id === d.accountId)) fail(BAD)
}

/** Like the server on GET /me: turn every due rule into real rows and move next_due forward. */
function generateDue(s: Store) {
  const today = todayISO(); let changed = false
  for (const r of s.rules) {
    if (!r.active || r.nextDue > today) continue
    const { dates, next } = dueDates(r.day, r.nextDue, today)
    for (const date of dates) {
      s.txs.push({ id: `t${String(++s.seq).padStart(6, '0')}`, kind: r.kind, amount: r.amount, title: r.title, date, category: plain(catOf(s, r.categoryId)!), account: accountOf(s, r.accountId) })
    }
    r.nextDue = next; changed = true
  }
  if (changed) save(s)
}

export const demoApi: Api = {
  categories: () => wait(catsOf(load())),
  createCategory: async (d) => {
    const s = load(); const name = checkCat(s, '', d.kind, d.name, d.icon)
    if (s.ownCats.length >= MAX_CUSTOM_CATEGORIES) fail(BAD)
    const id = uid('cat')
    s.ownCats.push({ id, key: `c_${id}`, name, kind: d.kind, icon: d.icon })
    save(s); return wait(catOf(s, id)!)
  },
  updateCategory: async (id, p) => {
    const s = load(); const cur = catOf(s, id)
    if (!cur) return fail('ไม่พบรายการนี้')
    if (p.name === undefined && p.icon === undefined) fail(BAD)
    const icon = p.icon ?? cur.icon
    // an unchanged name is not checked again: after a reset two categories may share one
    const name = p.name === undefined || p.name.trim() === cur.name ? cur.name : checkCat(s, id, cur.kind, p.name, icon)
    if (!/^[a-z0-9-]{1,32}$/.test(icon)) fail(BAD)
    if (cur.custom) s.ownCats = s.ownCats.map((c) => (c.id === id ? { ...c, name, icon } : c))
    else {
      const base = CATEGORIES.find((c) => c.id === id)!
      s.catEdits[id] = { ...(name !== base.name ? { name } : {}), ...(icon !== base.icon ? { icon } : {}) }
      if (!Object.keys(s.catEdits[id]).length) delete s.catEdits[id] // the default typed back
    }
    save(s); return wait(catOf(s, id)!)
  },
  resetCategory: async (id) => {
    const s = load(); const cur = catOf(s, id)
    if (!cur || cur.custom) fail('ไม่พบรายการนี้')
    delete s.catEdits[id]
    save(s); return wait(catOf(s, id)!)
  },
  deleteCategory: async (id, moveTo) => {
    const s = load(); const cur = catOf(s, id)
    if (!cur?.custom) return fail('ไม่พบรายการนี้')
    if (moveTo) {
      const to = catOf(s, moveTo)
      if (!to || to.id === id || to.kind !== cur.kind) return fail(BAD)
      s.txs = s.txs.map((t) => (t.category.id === id ? { ...t, category: plain(to) } : t))
      s.rules = s.rules.map((r) => (r.categoryId === id ? { ...r, categoryId: to.id } : r))
    } else if (s.txs.some((t) => t.category.id === id) || s.rules.some((r) => r.categoryId === id)) {
      throw new ApiError(409, 'หมวดนี้ยังมีรายการอยู่ เลือกหมวดที่จะย้ายไปก่อนนะ')
    }
    s.ownCats = s.ownCats.filter((c) => c.id !== id)
    save(s); return wait(undefined)
  },
  day: (date) => { const s = load(); return wait(computeDay(date, todayISO(), s.txs.map((t) => view(s, t)))) },
  summary: (month) => { const s = load(); return wait(computeSummary(month, s.txs.map((t) => view(s, t)), todayISO(), s.profile.monthlyBudget)) },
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
    const s = load(); const c = catOf(s, i.categoryId)
    if (!c || c.kind !== i.kind || !(i.amount > 0)) fail('ข้อมูลไม่ครบหรือไม่ถูกต้อง')
    const t: Tx = { id: `t${String(++s.seq).padStart(6, '0')}`, kind: i.kind, amount: i.amount, title: i.title.trim(), date: i.date, category: plain(c!), account: accountOf(s, i.accountId) }
    s.txs.push(t); save(s); return wait(view(s, t))
  },
  updateTx: async (id, i) => {
    const s = load(); const idx = s.txs.findIndex((t) => t.id === id); const c = catOf(s, i.categoryId)
    if (idx < 0) fail('ไม่พบรายการนี้')
    if (!c || c.kind !== i.kind || !(i.amount > 0)) fail('ข้อมูลไม่ครบหรือไม่ถูกต้อง')
    s.txs[idx] = { ...s.txs[idx], kind: i.kind, amount: i.amount, title: i.title.trim(), date: i.date, category: plain(c!), account: accountOf(s, i.accountId) }
    save(s); return wait(view(s, s.txs[idx]))
  },
  deleteTx: (id) => { const s = load(); s.txs = s.txs.filter((t) => t.id !== id); save(s); return wait(undefined) },
  accounts: () => { const s = load(); return wait(s.accounts.map((a) => full(s, a))) },
  createAccount: async (i) => {
    const s = load(); const name = i.name.trim()
    if (!name || name.length > 24 || s.accounts.length >= MAX_ACCOUNTS) fail(BAD)
    const a: Account = { id: uid('acc'), name, tone: i.tone ?? TONES[s.accounts.length % TONES.length] }
    s.accounts.push(a); if (i.openingBalance) s.opening[a.id] = r2(i.openingBalance)
    save(s); return wait(full(s, a))
  },
  updateAccount: async (id, p) => {
    const s = load(); const idx = s.accounts.findIndex((a) => a.id === id)
    if (idx < 0) fail('ไม่พบรายการนี้')
    const name = p.name === undefined ? s.accounts[idx].name : p.name.trim()
    if (!name || name.length > 24) fail(BAD)
    s.accounts[idx] = { ...s.accounts[idx], name, tone: p.tone ?? s.accounts[idx].tone }
    if (p.openingBalance !== undefined) s.opening[id] = r2(p.openingBalance)
    save(s); return wait(full(s, s.accounts[idx]))
  },
  deleteAccount: async (id) => {
    const s = load(); s.accounts = s.accounts.filter((a) => a.id !== id)
    s.txs = s.txs.map((t) => (t.account?.id === id ? { ...t, account: null } : t)) // history stays, like ON DELETE SET NULL
    s.transfers = s.transfers.filter((t) => t.from !== id && t.to !== id) // like ON DELETE CASCADE
    s.rules = s.rules.map((r) => (r.accountId === id ? { ...r, accountId: '' } : r)) // like ON DELETE SET NULL
    delete s.opening[id]
    save(s); return wait(undefined)
  },
  transfers: () => wait([...load().transfers].sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1))),
  createTransfer: async (i) => {
    const s = load(); const ids = new Set(s.accounts.map((a) => a.id))
    if (i.from === i.to || !ids.has(i.from) || !ids.has(i.to) || !(i.amount > 0) || i.note.trim().length > 80 || !i.date) fail(BAD)
    const t: Transfer = { id: uid('tr'), from: i.from, to: i.to, amount: r2(i.amount), date: i.date, note: i.note.trim() }
    s.transfers.unshift(t); save(s); return wait(t)
  },
  deleteTransfer: (id) => { const s = load(); s.transfers = s.transfers.filter((t) => t.id !== id); save(s); return wait(undefined) },
  recurring: () => wait(load().rules),
  createRule: async (d) => {
    const s = load(); checkRule(s, d)
    if (s.rules.length >= MAX_RULES) fail(BAD)
    const r: RecurringRule = { ...d, id: uid('rc'), title: d.title.trim(), nextDue: nextDue(d.day, todayISO()) }
    s.rules.push(r); save(s); return wait(r)
  },
  updateRule: async (id, d) => {
    const s = load(); const idx = s.rules.findIndex((r) => r.id === id)
    if (idx < 0) fail('ไม่พบรายการนี้')
    checkRule(s, d)
    const old = s.rules[idx]
    // only the future changes; a new day or a re-activation restarts from today (nothing is backfilled for the paused time)
    const next = d.day !== old.day || (!old.active && d.active) ? nextDue(d.day, todayISO()) : old.nextDue
    s.rules[idx] = { ...d, id, title: d.title.trim(), nextDue: next }
    save(s); return wait(s.rules[idx])
  },
  deleteRule: (id) => { const s = load(); s.rules = s.rules.filter((r) => r.id !== id); save(s); return wait(undefined) },
  me: () => {
    const s = load(); generateDue(s); const month = todayISO().slice(0, 7)
    const mine = s.txs.filter((t) => t.date.startsWith(month))
    return wait({ ...s.profile, salary: s.profile.salary ?? null, stats: { transactionsThisMonth: mine.length, daysRecorded: new Set(mine.map((t) => t.date)).size } })
  },
  updateMe: (p) => { const s = load(); s.profile = { ...s.profile, ...p } as Store['profile']; save(s); return wait(s.profile) },
  exportMonth: async (month) => {
    const s = load()
    const rows = s.txs.map((t) => view(s, t)).filter((t) => t.date.startsWith(month)).sort((a, b) => (a.date < b.date ? -1 : 1))
    const csv = '﻿วันที่,ประเภท,หมวดหมู่,ชื่อรายการ,จำนวนเงิน\n' + rows.map((t) =>
      [t.date, t.kind === 'income' ? 'รายรับ' : 'รายจ่าย', quote(t.category.name), quote(t.title), t.kind === 'income' ? t.amount : -t.amount].join(',')).join('\n')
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
