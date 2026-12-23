// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it } from 'vitest'
import { Mukky } from './Mukky'
import { Sheet } from './Sheet'

afterEach(cleanup)
window.matchMedia ??= ((q: string) => ({ matches: false, media: q })) as unknown as typeof window.matchMedia

it('plays the moving picture and offers the still one for reduced motion', () => {
  render(<Mukky pose="cheer" move size={100} alt="m" />)
  expect(screen.getByAltText('m').getAttribute('src')).toContain('cheer-move')
  expect(document.querySelector('source')!.getAttribute('srcset')).toContain('save.webp')
})

it('holds still while a sheet covers it, but not inside that sheet', () => {
  const ui = (open: boolean) => (<><Mukky pose="save" move size={100} alt="page" /><Sheet open={open} onClose={() => {}} title="t"><Mukky pose="hold" move size={100} alt="inside" /></Sheet></>)
  const { rerender } = render(ui(true))
  expect(screen.getByAltText('page').getAttribute('src')).toContain('save.webp')
  expect(screen.getByAltText('inside').getAttribute('src')).toContain('hold-move')
  rerender(ui(false))
  expect(screen.getByAltText('page').getAttribute('src')).toContain('save-move')
})

it('restarts the bounce on every tap', async () => {
  render(<Mukky pose="save" size={100} alt="m" pet />)
  const img = screen.getByAltText('m')
  expect(img).toHaveClass('b0')
  await userEvent.click(img)
  expect(img).toHaveClass('b1')
})
