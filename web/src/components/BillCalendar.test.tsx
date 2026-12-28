// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RecurringRule } from '../lib/types'
import { BillCalendar } from './BillCalendar'

afterEach(cleanup)
const rule = (id: string, title: string, amount: number, day: number): RecurringRule => ({ id, title, amount, day, kind: 'expense', categoryId: 'c', accountId: '', active: true, nextDue: '2027-02-01' })

describe('BillCalendar', () => {
  it('puts the bills on their day, adds them up, and moves day 31 to the last day of a short month', async () => {
    const onDay = vi.fn()
    const { container } = render(<BillCalendar rules={[rule('1', 'Netflix', 419, 5), rule('2', 'Spotify', 149, 5), rule('3', 'ค่าเช่าห้อง', 4500, 31)]} month="2027-02" onMonth={vi.fn()} day={null} onDay={onDay} catIcon={() => 'other'} />)
    expect(screen.getByText('฿5,068.00')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'วันที่ 28 ค่าเช่าห้อง ฿4,500.00' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'วันที่ 5 Netflix ฿419.00, Spotify ฿149.00' }))
    expect(onDay).toHaveBeenCalledWith(5)
    expect([...container.querySelectorAll('.bill-ic')].filter((i) => /brands/.test(i.getAttribute('src')!))).toHaveLength(2)
  })
})

describe('turning the page', () => {
  it('asks for the next month, shows it, and drops the old sheet', async () => {
    const onMonth = vi.fn()
    const at = (month: string) => <BillCalendar rules={[rule('1', 'Netflix', 419, 5)]} month={month} onMonth={onMonth} day={null} onDay={vi.fn()} catIcon={() => 'other'} />
    const { rerender } = render(at('2099-01'))
    await userEvent.click(screen.getByRole('button', { name: 'เดือนถัดไป' }))
    expect(onMonth).toHaveBeenCalledWith('2099-02')
    rerender(at('2099-02'))
    expect(screen.getAllByText('กุมภาพันธ์')[0]).toBeTruthy()
    await waitFor(() => expect(screen.queryByText('มกราคม')).toBeNull(), { timeout: 3000 })
  })
})
