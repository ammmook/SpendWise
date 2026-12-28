// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { demoApi } from '../lib/demoApi'
import { AddSheet } from './AddSheet'
import { CategoriesSheet } from './CategoriesSheet'

vi.mock('../lib/auth', async () => {
  const { demoApi } = await import('../lib/demoApi')
  return { isDemo: true, useAuth: () => ({ api: demoApi }) }
})
beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const show = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>)
const button = (name: string | RegExp) => screen.findByRole('button', { name })
const nameBox = () => screen.getByRole('textbox', { name: 'ชื่อหมวด' })

it('renames a default, changes its icon through the search, and gives the original back', async () => {
  show(<CategoriesSheet open onClose={() => {}} />)
  await userEvent.click(await button('แก้หมวด อาหาร'))
  expect(screen.getByText(/อาหารเฉลี่ย\/วัน/)).toBeTruthy() // warns that this one is counted
  expect(screen.queryByRole('button', { name: 'ลบหมวดนี้' })).toBeNull()
  expect((screen.getByRole('button', { name: 'บันทึกเลย' }) as HTMLButtonElement).disabled).toBe(true)
  await userEvent.clear(nameBox()); await userEvent.type(nameBox(), 'ของกิน')
  await userEvent.type(screen.getByRole('textbox', { name: 'ค้นหาไอคอน' }), 'คาเฟ่')
  expect(screen.getAllByRole('radio')).toHaveLength(1)
  await userEvent.click(screen.getByRole('radio', { name: 'กาแฟ' }))
  await userEvent.click(screen.getByRole('button', { name: 'บันทึกเลย' }))

  const row = await button('แก้หมวด ของกิน')
  expect(within(row).getByText('ปรับแล้ว')).toBeTruthy()
  expect(row.querySelector('img')!.src).toMatch(/coffee/)
  await userEvent.click(row)
  await userEvent.click(screen.getByRole('button', { name: 'คืนค่าเดิม' }))
  expect((await button('แก้หมวด อาหาร')).querySelector('img')!.src).toMatch(/food/)
})

it('stays on the form when the name is taken', async () => {
  show(<CategoriesSheet open onClose={() => {}} />)
  await button('แก้หมวด อาหาร')
  await userEvent.click(await button('เพิ่มหมวด'))
  await userEvent.type(nameBox(), 'อาหาร')
  await userEvent.click(screen.getByRole('button', { name: 'บันทึกเลย' }))
  await waitFor(() => expect((screen.getByRole('button', { name: 'บันทึกเลย' }) as HTMLButtonElement).disabled).toBe(false))
  expect((nameBox() as HTMLInputElement).value).toBe('อาหาร')
})

it('asks where the entries go before deleting a category that is used', async () => {
  const c = await demoApi.createCategory({ name: 'ค่าแมว', kind: 'expense', icon: 'cat' })
  const t = await demoApi.createTx({ categoryId: c.id, kind: 'expense', amount: 5, title: '', date: '2026-12-10' })
  show(<CategoriesSheet open onClose={() => {}} />)
  await userEvent.click(await button('แก้หมวด ค่าแมว'))
  await userEvent.click(screen.getByRole('button', { name: 'ลบหมวดนี้' }))
  await userEvent.click(await button('ลบ'))
  await screen.findByText('ย้ายรายการไปหมวดไหนดี?')
  expect(screen.queryByRole('button', { name: 'เงินเดือน' })).toBeNull() // income is not offered
  const go = screen.getByRole('button', { name: 'ย้ายแล้วลบ' }) as HTMLButtonElement
  expect(go.disabled).toBe(true)
  await userEvent.click(screen.getByRole('button', { name: 'ครอบครัว' }))
  await userEvent.click(go)
  await button('แก้หมวด อาหาร')
  await waitFor(() => expect(screen.queryByRole('button', { name: 'แก้หมวด ค่าแมว' })).toBeNull())
  expect((await demoApi.transactions({ month: '2026-12' })).find((x) => x.id === t.id)?.category.key).toBe('family')
})

it('a category made from the add page is picked straight away', async () => {
  show(<AddSheet open onClose={() => {}} />)
  await userEvent.click(await button('จัดการหมวด'))
  await userEvent.click(await button('เพิ่มหมวด'))
  await userEvent.type(nameBox(), 'ค่าแมว')
  await userEvent.click(screen.getByRole('radio', { name: 'แมว' }))
  await userEvent.click(screen.getAllByRole('button', { name: 'บันทึกเลย' }).at(-1)!)
  await waitFor(() => expect(screen.getByRole('button', { name: 'ค่าแมว' }).getAttribute('aria-pressed')).toBe('true'))
})
