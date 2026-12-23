// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { MukkyCheer } from './MukkyCheer'

afterEach(() => { cleanup(); vi.useRealTimers() })
const src = () => document.querySelector('img')!.getAttribute('src')

it('cheers and talks when tapped, then goes back after 2.6 seconds', () => {
  vi.useFakeTimers()
  render(<MukkyCheer pose="save" lines={['one', 'two']} on="a" />)
  const tap = () => fireEvent.click(screen.getByRole('button', { name: 'แตะ Mukky' }))
  tap()
  expect(screen.getByRole('status').textContent).toBe('one')
  expect(src()).toContain('cheer-move')
  tap()
  expect(screen.getByRole('status').textContent).toBe('two')
  act(() => vi.advanceTimersByTime(2600))
  expect(screen.getByRole('status').textContent).toBe('')
  expect(src()).toContain('save-move')
})

it('stays worried when tapped, and stops talking when the day changes', () => {
  const ui = render(<MukkyCheer pose="worry" lines={['big']} on="a" />)
  fireEvent.click(screen.getByRole('button', { name: 'แตะ Mukky' }))
  expect(src()).toContain('worry-move')
  ui.rerender(<MukkyCheer pose="worry" lines={['big']} on="b" />)
  expect(screen.getByRole('status').textContent).toBe('')
})
