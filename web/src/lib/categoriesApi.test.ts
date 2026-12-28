// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { compareMonths } from './compare'
import { CATEGORIES, demoApi } from './demoApi'
import { makeRealApi } from './realApi'

const food = CATEGORIES.find((c) => c.key === 'food')!
const saving = CATEGORIES.find((c) => c.key === 'saving')!
const other = CATEGORIES.find((c) => c.key === 'other')!
const side = CATEGORIES.find((c) => c.key === 'side')!
const byId = async (id: string) => (await demoApi.categories()).find((c) => c.id === id)
const spend = (categoryId: string, amount = 10, title = '') => demoApi.createTx({ categoryId, kind: 'expense', amount, title, date: '2026-12-10' })
const cat = (name: string, kind: 'expense' | 'income' = 'expense') => demoApi.createCategory({ name, kind, icon: 'cat' })

describe('demo categories (same rules as the server)', () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-14T05:00:00Z')) })
  afterEach(() => vi.useRealTimers())

  it('starts with the 12 untouched defaults', async () => {
    const list = await demoApi.categories()
    expect(list).toHaveLength(12)
    expect(list.every((c) => !c.custom && !c.edited && c.icon === c.key)).toBe(true)
  })

  it('renames a default, keeps the other field on a second edit, and resets', async () => {
    expect(await demoApi.updateCategory(food.id, { name: ' ของกิน ', icon: 'coffee' })).toEqual({ ...food, name: 'ของกิน', icon: 'coffee', custom: false, edited: true })
    expect(await demoApi.updateCategory(food.id, { icon: 'bubble-tea' })).toMatchObject({ name: 'ของกิน', icon: 'bubble-tea' })
    expect(await demoApi.resetCategory(food.id)).toEqual({ ...food, custom: false, edited: false })
    await demoApi.updateCategory(food.id, { name: 'ของกิน' })
    expect((await demoApi.updateCategory(food.id, { name: 'อาหาร' })).edited).toBe(false) // the default typed back
  })

  it('shows a change on old entries, search, summary, day and export', async () => {
    await demoApi.updateCategory(food.id, { name: 'ของกิน, ขนม', icon: 'coffee' })
    await demoApi.updateCategory(saving.id, { name: 'กองทุนแมว' })
    const hits = await demoApi.transactions({ month: '2026-12', q: 'ของกิน' })
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.every((t) => t.category.icon === 'coffee' && t.category.key === 'food')).toBe(true)
    const s = await demoApi.summary('2026-12')
    expect(s.byCategory.find((c) => c.category.key === 'food')?.category).toEqual({ ...food, name: 'ของกิน, ขนม', icon: 'coffee' })
    expect(s.savings).toBe(2615) // still counted by key
    const day = await demoApi.day('2026-12-09')
    expect(day.items.some((t) => t.category.name === 'ของกิน, ขนม')).toBe(true)
    expect(day.foodAvgPerDay).toBeGreaterThan(0)
    const csv = await new Promise<string>((done) => { const r = new FileReader(); r.onload = () => done(String(r.result)); void demoApi.exportMonth('2026-12').then((e) => r.readAsText(e.blob)) })
    expect(csv).toContain('"ของกิน, ขนม"')
    expect(csv).not.toContain('อาหาร')
  })

  it('adds an own category that entries and rules can use', async () => {
    const c = await cat('ค่าแมว')
    expect(c).toMatchObject({ name: 'ค่าแมว', icon: 'cat', custom: true, edited: false })
    expect((await spend(c.id)).category).toEqual({ id: c.id, key: c.key, name: 'ค่าแมว', kind: 'expense', icon: 'cat' })
    await demoApi.createRule({ kind: 'expense', categoryId: c.id, accountId: '', amount: 5, title: 'ทราย', day: 14, active: true })
    await demoApi.me() // creates today's entry
    expect((await demoApi.transactions({ month: '2026-12', q: 'ทราย' }))[0].category.id).toBe(c.id)
    await expect(demoApi.resetCategory(c.id)).rejects.toThrow('ไม่พบ')
  })

  it('refuses bad names, bad icons and duplicates', async () => {
    await cat('Pets')
    await expect(cat('pets ')).rejects.toMatchObject({ status: 409 })
    await expect(cat('อาหาร')).rejects.toMatchObject({ status: 409 })
    await expect(demoApi.updateCategory(food.id, { name: 'PETS' })).rejects.toMatchObject({ status: 409 })
    await expect(cat('Pets', 'income')).resolves.toBeTruthy()
    await expect(cat('  ')).rejects.toThrow()
    await expect(cat('ก'.repeat(25))).rejects.toThrow()
    await expect(demoApi.createCategory({ name: 'x', kind: 'expense', icon: '../x' })).rejects.toThrow()
    await expect(demoApi.updateCategory(food.id, { icon: '../x' })).rejects.toThrow()
    await expect(demoApi.updateCategory(food.id, {})).rejects.toThrow()
    expect((await byId(food.id))?.edited).toBe(false)
  })

  it('moves entries and rules before deleting, and never deletes a default', async () => {
    const c = await cat('ค่าแมว')
    const t = await spend(c.id, 120, 'ทราย')
    const r = await demoApi.createRule({ kind: 'expense', categoryId: c.id, accountId: '', amount: 5, title: '', day: 20, active: true })
    await expect(demoApi.deleteCategory(c.id)).rejects.toMatchObject({ status: 409 })
    await expect(demoApi.deleteCategory(c.id, side.id)).rejects.toThrow() // income
    await expect(demoApi.deleteCategory(c.id, c.id)).rejects.toThrow()
    await demoApi.deleteCategory(c.id, other.id)
    expect((await demoApi.transactions({ month: '2026-12' })).find((x) => x.id === t.id)).toMatchObject({ amount: 120, category: { id: other.id } })
    expect((await demoApi.recurring()).find((x) => x.id === r.id)?.categoryId).toBe(other.id)
    expect(await byId(c.id)).toBeUndefined()
    await demoApi.deleteCategory((await cat('ว่าง')).id) // unused: no moveTo needed
    await expect(demoApi.deleteCategory(food.id)).rejects.toThrow('ไม่พบ')
  })

  it('allows 30 own categories', async () => {
    vi.spyOn(globalThis, 'setTimeout').mockImplementation(((fn: () => void) => { fn(); return 0 }) as never) // skip the pretend network delay
    for (let i = 0; i < 30; i++) await cat(`c${i}`)
    await expect(cat('one more')).rejects.toThrow()
  })

  it('opens data saved before categories could change', async () => {
    await demoApi.categories()
    const old = JSON.parse(localStorage.getItem('mukky.demo.v1')!)
    delete old.ownCats; delete old.catEdits
    for (const t of old.txs) delete t.category.icon
    localStorage.setItem('mukky.demo.v1', JSON.stringify(old))
    expect(await demoApi.categories()).toHaveLength(12)
    expect((await demoApi.transactions({ month: '2026-12' })).every((t) => t.category.icon === t.category.key)).toBe(true)
  })

  it('passes the icon on to the month comparison', async () => {
    await demoApi.updateCategory(food.id, { icon: 'coffee' })
    const cur = await demoApi.transactions({ month: '2026-12' })
    const prev = [{ ...cur[0], kind: 'expense' as const, date: '2026-11-01', amount: 1 }]
    expect(compareMonths('2026-12', '2026-12-14', cur, prev)!.changes.find((c) => c.key === 'food')?.icon).toBe('coffee')
  })
})

describe('real API categories', () => {
  afterEach(() => vi.unstubAllGlobals())
  const mock = (status: number, body?: unknown) => {
    const fn = vi.fn(async (_u: string, _i?: RequestInit) => new Response(body === undefined ? null : JSON.stringify(body), { status }))
    vi.stubGlobal('fetch', fn)
    return fn
  }
  const api = makeRealApi('', async () => 't')
  const sent = (fn: ReturnType<typeof mock>) => fn.mock.calls.map(([u, i]) => [i?.method, u, i?.body && JSON.parse(i.body as string)])

  it('calls the category endpoints', async () => {
    const fn = mock(200, {})
    await api.createCategory({ name: 'ค่าแมว', kind: 'expense', icon: 'cat' })
    await api.updateCategory('c1', { name: 'ใหม่' })
    await api.resetCategory('c1')
    expect(sent(fn)).toEqual([
      ['POST', '/api/v1/categories', { name: 'ค่าแมว', kind: 'expense', icon: 'cat' }],
      ['PATCH', '/api/v1/categories/c1', { name: 'ใหม่' }],
      ['POST', '/api/v1/categories/c1/reset', undefined],
    ])
    const del = mock(204)
    await api.deleteCategory('c1')
    await api.deleteCategory('c1', 'c2')
    expect(sent(del).map((c) => c.slice(0, 2))).toEqual([['DELETE', '/api/v1/categories/c1'], ['DELETE', '/api/v1/categories/c1?moveTo=c2']])
  })

  it('falls back to the key when an older server sends no icon', async () => {
    const old = { id: 'c', key: 'food', name: 'อาหาร', kind: 'expense' }
    mock(200, { items: [old, { ...old, icon: 'coffee' }] })
    expect((await api.categories()).map((c) => c.icon)).toEqual(['food', 'coffee'])
    mock(200, { items: [{ id: 't', category: old }] })
    expect((await api.transactions({ month: '2026-12' }))[0].category.icon).toBe('food')
    expect((await api.day('2026-12-01')).items[0].category.icon).toBe('food')
    mock(200, { byCategory: [{ category: old, total: 1, percent: 100 }] })
    expect((await api.summary('2026-12')).byCategory[0].category.icon).toBe('food')
  })
})
