// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { Shell } from './Shell'

const api: Record<string, unknown> = {}
vi.mock('../lib/auth', () => ({ useAuth: () => ({ api }) }))
vi.mock('./AddSheet', () => ({ AddSheet: () => null }))
vi.mock('./ChatSheet', () => ({ ChatSheet: ({ open }: { open: boolean }) => (open ? <p>chat open</p> : null) }))

const show = (chat?: () => void) => {
  Object.assign(api, { me: async () => ({}), summary: async () => ({ balance: 3307.07 }), chat })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/summary']}><Routes><Route element={<Shell />}><Route path="*" element={<p>page</p>} /></Route></Routes></MemoryRouter>
    </QueryClientProvider>,
  )
}

it('names every menu item even where only its icon shows, and marks the current page', async () => {
  show()
  // jsdom reads no stylesheet, so the side menu and the phone menu are both here
  for (const name of ['รายวัน', 'รายการ', 'สรุปเดือน', 'ฉัน']) expect(screen.getAllByRole('link', { name })).toHaveLength(2)
  expect(screen.getAllByRole('button', { name: 'เพิ่มรายการ' })).toHaveLength(2)
  for (const l of screen.getAllByRole('link', { current: 'page' })) expect(l.textContent).toBe('สรุปเดือน')
  await waitFor(() => expect(screen.getByRole('link', { name: /คงเหลือเดือนนี้/ }).textContent).toContain('3,307.07'))
})

it('offers the chat only when the server has one', async () => {
  show()
  expect(screen.queryByRole('button', { name: 'คุยกับมุกิมันนี่' })).toBeNull()
})

it('opens the chat', async () => {
  show(() => {})
  screen.getAllByRole('button', { name: 'คุยกับมุกิมันนี่' })[0].click()
  expect(await screen.findByText('chat open')).toBeTruthy()
})
