import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { inlineMd } from './inlineMd'

const html = (s: string) => renderToStaticMarkup(<>{inlineMd(s)}</>)

describe('inlineMd', () => {
  it('renders bold and italic', () => {
    expect(html('ใช้ไป **฿1,200** *(นับถึงวันนี้)*')).toBe('ใช้ไป <strong>฿1,200</strong> <em>(นับถึงวันนี้)</em>')
  })
  it('leaves unclosed or spaced markers as text (mid-stream, 5 * 3)', () => {
    expect(html('**ยังพิมพ์ไม่จบ')).toBe('**ยังพิมพ์ไม่จบ')
    expect(html('5 * 3 * 2')).toBe('5 * 3 * 2')
  })
  it('never injects html', () => {
    expect(html('**<b>x</b>**')).toBe('<strong>&lt;b&gt;x&lt;/b&gt;</strong>')
  })
})
