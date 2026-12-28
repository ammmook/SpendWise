import { describe, expect, it } from 'vitest'
import { CATEGORIES } from './demoApi'
import type { CategoryFull } from './types'
import { parseVoice } from './voice'

const defaults: CategoryFull[] = CATEGORIES.map((c) => ({ ...c, custom: false, edited: false }))
const own = (name: string, kind: 'expense' | 'income' = 'expense'): CategoryFull => ({ id: name, key: `c_${name}`, name, kind, icon: 'cat', custom: true, edited: false })
const said = (text: string, cats: CategoryFull[]) => parseVoice(text, cats, [])

describe('parseVoice categories', () => {
  it('still finds the defaults by their words', () => {
    expect(said('กินข้าว 50 บาท', defaults)).toMatchObject({ categoryKey: 'food', kind: 'expense', amount: 50 })
  })

  it('prefers a category the user named over the built-in words', () => {
    expect(said('ซื้ออาหารแมว 300', [...defaults, own('แมว')]).categoryKey).toBe('c_แมว')
    expect(said('ปันผลหุ้น 900', [...defaults, own('ปันผล', 'income')])).toMatchObject({ categoryKey: 'c_ปันผล', kind: 'income' })
  })

  it('takes the longest name when several match', () => {
    expect(said('ค่าแมว 300', [...defaults, own('แมว'), own('ค่าแมว')]).categoryKey).toBe('c_ค่าแมว')
  })

  it('finds a renamed default by its new name', () => {
    const cats = defaults.map((c) => (c.key === 'other' ? { ...c, name: 'จิปาถะ', edited: true } : c))
    expect(said('จิปาถะ 20', cats).categoryKey).toBe('other')
  })
})
