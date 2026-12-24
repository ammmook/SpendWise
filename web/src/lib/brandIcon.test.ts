import { describe, expect, it, test } from 'vitest'
import { BRAND_KEYS, brandIcon, brandOf, brandSrc } from './brandIcon'

describe('brandOf', () => {
  test.each([
    ['Netflix', 'netflix'], ['ค่า Spotify Family', 'spotify'], ['ค่าNetflixรายเดือน', 'netflix'], ['YouTube  Music', 'youtube-music'], ['YouTube Premium', 'youtube'],
    ['LINE MAN', 'lineman'], ['ไลน์แมน', 'lineman'], ['Disney+ Hotstar', 'disney-plus'], ['Netflix + Spotify', 'netflix'], ['เน็ตบ้านทรู', 'true'], ['TrueID', 'trueid'],
  ])('%s is %s', (title, key) => expect(brandOf(title)).toBe(key))
  test.each(['', 'ค่าเช่าห้อง', 'คอร์สออนไลน์', 'online course', 'canvas', 'ค่าไฟ', 'peach'])('%s is no brand', (title) => {
    expect(brandOf(title)).toBeNull(); expect(brandIcon(title)).toBeUndefined()
  })
  it('has a picture for every brand', () => expect(BRAND_KEYS.filter((k) => !brandSrc(k))).toEqual([]))
})
