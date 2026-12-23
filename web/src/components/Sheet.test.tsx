// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Sheet } from './Sheet'

it('Esc closes only the sheet on top, and the page scrolls again after the last one', () => {
  const page = vi.fn(), ask = vi.fn()
  const ui = (first: boolean, second: boolean) => (<><Sheet kind="full" open={first} onClose={page} title="page">a</Sheet><Sheet open={second} onClose={ask} title="ask">b</Sheet></>)
  const { rerender } = render(ui(true, false))
  rerender(ui(true, true))
  fireEvent.keyDown(document, { key: 'Escape' })
  expect([page.mock.calls.length, ask.mock.calls.length]).toEqual([0, 1])
  rerender(ui(true, false))
  expect(document.body.style.overflow).toBe('hidden')
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(page).toHaveBeenCalledTimes(1)
  rerender(ui(false, false))
  expect(document.body.style.overflow).toBe('')
})
