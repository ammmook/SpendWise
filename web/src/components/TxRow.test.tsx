// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import type { Tx } from '../lib/types'
import { TxRow } from './TxRow'

afterEach(cleanup)
const tx = { id: '1', kind: 'expense', amount: 25, title: 'ไก่ทอด', date: '2026-12-09', category: { id: 'c', key: 'food', name: 'อาหาร' } } as Tx

it('can be deleted with the keyboard, after a confirmation', async () => {
  const onDelete = vi.fn(), onOpen = vi.fn(), user = userEvent.setup()
  render(<TxRow tx={tx} onOpen={onOpen} onDelete={onDelete} />)
  await user.tab(); await user.tab(); await user.keyboard('{Enter}')
  expect(screen.getByRole('alertdialog', { name: 'ยืนยันลบรายการ' })).toBeTruthy()
  expect(onDelete).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'ลบ' }))
  expect(onDelete).toHaveBeenCalledWith(tx)
  expect(onOpen).not.toHaveBeenCalled()
})
