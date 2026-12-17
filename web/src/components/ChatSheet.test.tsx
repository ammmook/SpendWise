// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Api } from '../lib/types'
import { ChatSheet } from './ChatSheet'

const api = vi.hoisted(() => ({ current: {} as Partial<Api> }))
vi.mock('../lib/auth', () => ({ useAuth: () => ({ api: api.current }) }))

const summary = { month: '2026-12', empty: false, income: 20000, expense: 12000, balance: 8000, savings: 3000, spentPercent: 60, avgPerDay: 400, daysElapsed: 17, budget: null, byCategory: [], daily: [] }
function setup(chat?: Api['chat']) {
  api.current = {
    me: async () => ({ id: 'u', displayName: 'มุกกี้', email: 'a@b.c', monthlyBudget: null, salary: 30000 }),
    summary: async () => summary, accounts: async () => [], recurring: async () => [], chat,
  }
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const onClose = vi.fn()
  const ui = <QueryClientProvider client={qc}><ChatSheet open onClose={onClose} /></QueryClientProvider>
  return { ...render(ui), onClose }
}

describe('ChatSheet', () => {
  afterEach(cleanup)

  it('renders nothing in demo mode (no chat on the api)', () => {
    setup(undefined)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('tells the user the chat is not saved and offers suggestions', async () => {
    setup(vi.fn())
    expect(await screen.findByText(/ไม่ถูกบันทึก/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /ถ้าเดือนหน้าอยากออม 5,000/ })).toBeInTheDocument()
  })

  it('sends typed text with the money context and shows the streamed reply', async () => {
    const chat = vi.fn<NonNullable<Api['chat']>>(async (_m, _c, onChunk) => { onChunk('ลองลดค่ากาแฟ') })
    setup(chat)
    const input = await screen.findByLabelText('ข้อความ')
    await waitFor(() => expect(input).toHaveAttribute('placeholder', expect.stringContaining('ถามเรื่องเงิน')))
    await userEvent.type(input, 'ออมยังไง')
    await userEvent.click(screen.getByRole('button', { name: 'ส่ง' }))
    expect(await screen.findByText('ลองลดค่ากาแฟ')).toBeInTheDocument()
    const [msgs, context] = chat.mock.calls[0]
    expect(msgs).toEqual([{ role: 'user', content: 'ออมยังไง' }])
    expect(context).toContain('เงินเดือน ฿30,000.00')
    expect(input).toHaveValue('')
  })

  it('send is disabled for empty text', async () => {
    setup(vi.fn())
    expect(await screen.findByRole('button', { name: 'ส่ง' })).toBeDisabled()
  })

  it('shows the error with a retry button, and "New chat" clears the chat', async () => {
    const chat = vi.fn<NonNullable<Api['chat']>>().mockRejectedValueOnce(new Error('ใช้เต็มโควตาแล้ว')).mockImplementation(async (_m, _c, on) => on('โอเค'))
    setup(chat)
    await waitFor(async () => expect(await screen.findByRole('button', { name: /แบ่งเงินเดือน/ })).toBeEnabled())
    await userEvent.click(screen.getByRole('button', { name: /แบ่งเงินเดือน/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('ใช้เต็มโควตาแล้ว')
    await userEvent.click(screen.getByRole('button', { name: 'ลองใหม่' }))
    expect(await screen.findByText('โอเค')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'New chat' }))
    expect(screen.queryByText('โอเค')).toBeNull()
  })
})
