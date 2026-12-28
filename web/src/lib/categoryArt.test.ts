import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CATEGORY_ART, categoryArt, findIcons } from './categoryArt'

describe('category icons', () => {
  const ids = Object.keys(CATEGORY_ART)

  it('has a picture and an id the server accepts for every entry', () => {
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9-]{1,32}$/)
      expect(existsSync(`src/assets/categories/${id}.webp`), id).toBe(true)
      expect(categoryArt(id).src, id).toBeTruthy()
    }
    // and no picture was drawn but left out of the picker
    expect(readdirSync('src/assets/categories').map((f) => f.replace('.webp', '')).sort()).toEqual([...ids].sort())
    expect(ids).toHaveLength(72)
    expect(new Set(ids.map((id) => CATEGORY_ART[id].name)).size).toBe(72)
  })

  it('shows "other" for an icon it does not know, also for names every object has', () => {
    expect(categoryArt('from-the-future').src).toBe(categoryArt('other').src)
    expect(categoryArt('constructor').src).toBe(categoryArt('other').src)
  })

  it('lists every icon once and searches by name, extra word and group', () => {
    expect(findIcons().flatMap((g) => g.icons).sort()).toEqual([...ids].sort())
    expect(findIcons(' แมว ').flatMap((g) => g.icons)).toEqual(['cat'])
    expect(findIcons('ฟิตเนส').flatMap((g) => g.icons)).toEqual(['dumbbell'])
    expect(findIcons('CAMERA').flatMap((g) => g.icons)).toEqual(['camera'])
    expect(findIcons('ไม่มีแน่ๆ')).toEqual([])
  })
})
