// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import { useCategories } from './categories'
import { demoApi } from './demoApi'

vi.mock('./auth', async () => {
  const { demoApi } = await import('./demoApi')
  return { useAuth: () => ({ api: demoApi }) }
})
beforeEach(() => localStorage.clear())

it('changes show in the list, and a used category asks where its entries go', async () => {
  const qc = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  const { result } = renderHook(() => useCategories(), { wrapper })
  await waitFor(() => expect(result.current.categories).toHaveLength(12))

  const pet = await act(() => result.current.add({ name: 'ค่าแมว', kind: 'expense', icon: 'cat' }))
  await waitFor(() => expect(result.current.categories).toHaveLength(13))
  await act(() => result.current.update(pet.id, { name: 'น้องเหมียว' }))
  await waitFor(() => expect(result.current.categories.find((c) => c.id === pet.id)?.name).toBe('น้องเหมียว'))
  await expect(act(() => result.current.add({ name: 'น้องเหมียว', kind: 'expense', icon: 'cat' }))).rejects.toThrow('มีหมวดชื่อนี้')

  await demoApi.createTx({ categoryId: pet.id, kind: 'expense', amount: 1, title: '', date: '2026-12-10' })
  expect(await act(() => result.current.remove(pet.id))).toBe(false)
  expect(await act(() => result.current.remove(pet.id, 'cat-other'))).toBe(true)
  await waitFor(() => expect(result.current.categories).toHaveLength(12))
})
