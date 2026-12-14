// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { CATEGORIES, demoApi, demoUsers } from './demoApi'

const food = CATEGORIES.find((c) => c.key === 'food')!
const salary = CATEGORIES.find((c) => c.key === 'salary')!

describe('demoApi', () => {
  beforeEach(() => localStorage.clear())

  it('creates, updates and deletes a transaction', async () => {
    const t = await demoApi.createTx({ categoryId: food.id, kind: 'expense', amount: 50, title: '  ข้าว  ', date: '2026-12-10' })
    expect(t.title).toBe('ข้าว')

    const u = await demoApi.updateTx(t.id, { categoryId: food.id, kind: 'expense', amount: 80, title: 'ข้าวผัด', date: '2026-12-10' })
    expect(u.amount).toBe(80)

    await demoApi.deleteTx(t.id)
    const list = await demoApi.transactions({ month: '2026-12', q: 'ข้าวผัด' })
    expect(list).toHaveLength(0)
  })

  it('rejects a category whose kind does not match', async () => {
    await expect(demoApi.createTx({ categoryId: salary.id, kind: 'expense', amount: 10, title: '', date: '2026-12-10' })).rejects.toThrow('ไม่ถูกต้อง')
  })

  it('rejects a zero amount', async () => {
    await expect(demoApi.createTx({ categoryId: food.id, kind: 'expense', amount: 0, title: '', date: '2026-12-10' })).rejects.toThrow()
  })

  it('rejects updating a missing transaction', async () => {
    await expect(demoApi.updateTx('nope', { categoryId: food.id, kind: 'expense', amount: 1, title: '', date: '2026-12-10' })).rejects.toThrow('ไม่พบ')
  })

  it('filters transactions by kind', async () => {
    const incomes = await demoApi.transactions({ month: '2026-12', kind: 'income' })
    expect(incomes.length).toBeGreaterThan(0)
    expect(incomes.every((t) => t.kind === 'income')).toBe(true)
  })

  it('saves the salary and returns it from me()', async () => {
    expect((await demoApi.me()).salary).toBeNull()
    await demoApi.updateMe({ salary: 30000 })
    expect((await demoApi.me()).salary).toBe(30000)
  })

  it('clears the budget when updateMe gets null', async () => {
    await demoApi.updateMe({ monthlyBudget: 5000 })
    const p = await demoApi.updateMe({ monthlyBudget: null })
    expect(p.monthlyBudget).toBeNull()
  })
})

describe('demoUsers', () => {
  beforeEach(() => localStorage.clear())

  it('signs in a newly added user case-insensitively', () => {
    demoUsers.add('New@Example.com', 'secret1')
    expect(demoUsers.exists('new@example.com')).toBe(true)
    expect(demoUsers.check('NEW@example.com', 'secret1')).toBe(true)
    expect(demoUsers.check('new@example.com', 'wrong')).toBe(false)
  })

  it('always knows the built-in demo account', () => {
    expect(demoUsers.check('mukky@example.com', 'mukky1234')).toBe(true)
  })

  describe('accounts', () => {
    const base = { categoryId: food.id, kind: 'expense' as const, amount: 10, title: '', date: '2026-12-10' }

    it('starts with the two default accounts', async () => {
      expect((await demoApi.accounts()).map((a) => a.name)).toEqual(['เงินสด', 'บัญชีธนาคาร'])
    })

    it('does not mutate a list it already returned', async () => {
      const before = await demoApi.accounts()
      await demoApi.createAccount({ name: 'ใหม่' })
      expect(before).toHaveLength(2)
      expect(await demoApi.accounts()).toHaveLength(3)
    })

    it('attaches an account to a transaction and shows renames', async () => {
      const [cash] = await demoApi.accounts()
      const t = await demoApi.createTx({ ...base, accountId: cash.id })
      expect(t.account?.name).toBe('เงินสด')
      await demoApi.updateAccount(cash.id, { name: 'กระเป๋าตัง' })
      const list = await demoApi.transactions({ month: '2026-12', q: '' })
      expect(list.find((x) => x.id === t.id)?.account?.name).toBe('กระเป๋าตัง')
    })

    it('leaves the account empty when none is sent', async () => {
      expect((await demoApi.createTx(base)).account).toBeNull()
    })

    it('rejects an unknown account id', async () => {
      await expect(demoApi.createTx({ ...base, accountId: 'nope' })).rejects.toThrow('ไม่ถูกต้อง')
    })

    it('keeps the history when an account is deleted', async () => {
      const [cash] = await demoApi.accounts()
      const t = await demoApi.createTx({ ...base, accountId: cash.id })
      await demoApi.deleteAccount(cash.id)
      const list = await demoApi.transactions({ month: '2026-12', q: '' })
      expect(list.find((x) => x.id === t.id)?.account).toBeNull()
      expect(await demoApi.accounts()).toHaveLength(1)
    })

    it('limits to 10 accounts and rejects blank names', async () => {
      for (let i = (await demoApi.accounts()).length; i < 10; i++) await demoApi.createAccount({ name: `a${i}` })
      await expect(demoApi.createAccount({ name: 'one more' })).rejects.toThrow()
      await expect(demoApi.updateAccount((await demoApi.accounts())[0].id, { name: '  ' })).rejects.toThrow()
    })
  })
})
