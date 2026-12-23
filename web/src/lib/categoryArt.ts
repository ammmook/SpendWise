const urls = import.meta.glob<string>('../assets/categories/*.webp', { eager: true, query: '?url', import: 'default' })

/** Per category: the 3D icon, the strong colour (bars) and the pale one (tile behind the icon, chips). */
export const CATEGORY_ART: Record<string, { name: string; bar: string; tint: string }> = {
  food: { name: 'อาหาร', bar: '#ff8a3d', tint: '#ffebdd' },
  travel: { name: 'เดินทาง', bar: '#3d8bf2', tint: '#dfedff' },
  shopping: { name: 'ช้อปปิ้ง', bar: '#f5b914', tint: '#fff3cc' },
  family: { name: 'ครอบครัว', bar: '#ff6aa2', tint: '#ffe3ee' },
  trip: { name: 'ท่องเที่ยว', bar: '#7c5cf5', tint: '#e9e3ff' },
  debt: { name: 'หนี้', bar: '#e5484d', tint: '#ffe1e1' },
  saving: { name: 'เงินออม', bar: '#2ec4a0', tint: '#d8f5ec' },
  subscription: { name: 'สมาชิก/บันเทิง', bar: '#14b3d1', tint: '#d9f5fa' },
  other: { name: 'รายจ่ายอื่นๆ', bar: '#b79ae8', tint: '#f1eafc' },
  salary: { name: 'เงินเดือน', bar: '#2ec4a0', tint: '#d8f5ec' },
  side: { name: 'รายได้เสริม', bar: '#e0a10a', tint: '#fff1bf' },
  owed: { name: 'เงินค้าง', bar: '#f0703c', tint: '#ffe9de' },
}

export function categoryArt(key: string) {
  const k = key in CATEGORY_ART ? key : 'other'
  return { ...CATEGORY_ART[k], src: urls[`../assets/categories/${k}.webp`] }
}
