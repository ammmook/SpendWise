// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CATEGORIES, demoApi } from './demoApi'
import { dueDates } from './recurringDates'
import { makeRealApi } from './realApi'
import type { RuleDraft } from './types'

const food = CATEGORIES.find((c) => c.key === 'food')!
const salary = CATEGORIES.find((c) => c.key === 'salary')!
const draft = (o: Partial<RuleDraft> = {}): RuleDraft => ({ kind: 'expense', amount: 500, title: 'ค่าเช่า', categoryId: food.id, accountId: '', day: 5, active: true, ...o })

describe('demo balances and transfers', () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-14T05:00:00Z')) })
  afterEach(() => vi.useRealTimers())

  it('balance = opening + income - expense + transfers in - out, server-style on /accounts', async () => {
    const [cash, bank] = await demoApi.accounts()
    await demoApi.updateAccount(cash.id, { openingBalance: 100 })
    await demoApi.createTx({ categoryId: food.id, kind: 'expense', amount: 30, title: '', date: '2026-12-10', accountId: cash.id })
    await demoApi.createTx({ categoryId: salary.id, kind: 'income', amount: 1000, title: '', date: '2026-12-10', accountId: bank.id })
    await demoApi.createTx({ categoryId: food.id, kind: 'expense', amount: 999, title: 'no account', date: '2026-12-10' }) // counts for nobody
    await demoApi.createTransfer({ from: bank.id, to: cash.id, amount: 300, date: '2026-12-11', note: 'ถอน' })
    const [c, b] = await demoApi.accounts()
    expect(c.balance).toBe(370)
    expect(b.balance).toBe(700)
    expect(c.openingBalance).toBe(100)
  })

  it('rejects bad transfers', async () => {
    const [cash, bank] = await demoApi.accounts()
    const ok = { from: cash.id, to: bank.id, amount: 10, date: '2026-12-11', note: '' }
    await expect(demoApi.createTransfer({ ...ok, to: cash.id })).rejects.toThrow()
    await expect(demoApi.createTransfer({ ...ok, to: 'other-users-account' })).rejects.toThrow()
    await expect(demoApi.createTransfer({ ...ok, amount: 0 })).rejects.toThrow()
  })

  it('deleting an account removes the transfers that touch it', async () => {
    const [cash, bank] = await demoApi.accounts()
    await demoApi.createTransfer({ from: cash.id, to: bank.id, amount: 10, date: '2026-12-11', note: '' })
    await demoApi.deleteAccount(cash.id)
    expect(await demoApi.transfers()).toHaveLength(0)
  })
})

describe('demo recurring rules', () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-14T05:00:00Z')) })
  afterEach(() => vi.useRealTimers())

  it('creates entries when the app opens, once, and moves next_due', async () => {
    const r = await demoApi.createRule(draft({ day: 14 })) // due today
    expect(r.nextDue).toBe('2026-12-14')
    const before = (await demoApi.transactions({ month: '2026-12' })).length
    await demoApi.me()
    await demoApi.me() // calling again must not duplicate
    const list = await demoApi.transactions({ month: '2026-12' })
    expect(list.length).toBe(before + 1)
    expect(list.find((t) => t.title === 'ค่าเช่า')?.date).toBe('2026-12-14')
    expect((await demoApi.recurring())[0].nextDue).toBe('2027-01-14')
  })

  it('does nothing for a rule that is not due, paused, or deleted', async () => {
    await demoApi.createRule(draft({ day: 20 }))
    const paused = await demoApi.createRule(draft({ day: 14, active: false, title: 'พัก' }))
    const gone = await demoApi.createRule(draft({ day: 14, title: 'ลบ' }))
    await demoApi.deleteRule(gone.id)
    const before = (await demoApi.transactions({ month: '2026-12' })).length
    await demoApi.me()
    expect((await demoApi.transactions({ month: '2026-12' })).length).toBe(before)
    expect(paused.active).toBe(false)
  })

  it('a deleted generated entry is not created again', async () => {
    await demoApi.createRule(draft({ day: 14 }))
    await demoApi.me()
    const t = (await demoApi.transactions({ month: '2026-12' })).find((x) => x.title === 'ค่าเช่า')!
    await demoApi.deleteTx(t.id)
    await demoApi.me()
    expect((await demoApi.transactions({ month: '2026-12' })).some((x) => x.title === 'ค่าเช่า')).toBe(false)
  })

  it('validates category kind, day and account', async () => {
    await expect(demoApi.createRule(draft({ categoryId: salary.id }))).rejects.toThrow() // income category on an expense rule
    await expect(demoApi.createRule(draft({ day: 32 }))).rejects.toThrow()
    await expect(demoApi.createRule(draft({ accountId: 'nope' }))).rejects.toThrow()
  })

  it('re-activating restarts from today instead of backfilling the paused time', async () => {
    const r = await demoApi.createRule(draft({ day: 5, active: false }))
    const u = await demoApi.updateRule(r.id, draft({ day: 5, active: true }))
    expect(u.nextDue).toBe('2027-01-05')
  })
})

describe('dueDates', () => {
  it('catches up missed months but never more than 12, ending after today', () => {
    expect(dueDates(31, '2026-01-31', '2026-04-30')).toEqual({ dates: ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30'], next: '2026-05-31' })
    const long = dueDates(1, '2020-01-01', '2026-12-14')
    expect(long.dates).toHaveLength(12)
    expect(long.dates[11]).toBe('2026-12-01')
    expect(long.next).toBe('2027-01-01')
  })
})

describe('real api routes', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('calls /transfers and /recurring', async () => {
    const fn = vi.fn(async (_u: string, _i?: RequestInit) => new Response(JSON.stringify({ items: [] }), { status: 200 }))
    vi.stubGlobal('fetch', fn)
    const api = makeRealApi('http://x', async () => 't')
    await api.transfers(); await api.recurring()
    await api.createTransfer({ from: 'a', to: 'b', amount: 5, date: '2026-12-01', note: '' })
    await api.updateRule('r1', draft())
    await api.deleteTransfer('t1'); await api.deleteRule('r1')
    expect(fn.mock.calls.map((c) => `${c[1]?.method ?? 'GET'} ${String(c[0]).replace('http://x/api/v1', '')}`)).toEqual([
      'GET /transfers', 'GET /recurring', 'POST /transfers', 'PATCH /recurring/r1', 'DELETE /transfers/t1', 'DELETE /recurring/r1'])
  })
})
