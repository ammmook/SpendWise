// Voice → draft transaction. Front-end only: turns a Thai transcript into kind / amount / category / account guesses.
// TODO(backend): swap parseVoice for a server call (or LLM) if keyword matching is not enough.
import type { Account } from './accounts'
import type { CategoryFull, Kind } from './types'

export interface VoiceDraft { kind: Kind; amount: number; categoryKey: string; accountId: string; title: string }

const KEYWORDS: [string, string[]][] = [
  ['salary', ['เงินเดือน', 'โบนัส']],
  ['side', ['ฟรีแลนซ์', 'งานเสริม', 'ขายของ', 'รายได้เสริม', 'ค่าจ้าง']],
  ['owed', ['คืนเงิน', 'เขาคืน', 'เพื่อนคืน', 'เงินค้าง', 'ยืมมาคืน']],
  ['debt', ['หนี้', 'ผ่อน', 'บัตรเครดิต', 'ดอกเบี้ย']],
  ['saving', ['ออม', 'เก็บเงิน', 'ลงทุน', 'กองทุน']],
  ['subscription', ['netflix', 'spotify', 'youtube', 'สมาชิก', 'รายเดือน', 'ค่าเน็ต', 'ค่าโทรศัพท์']],
  ['trip', ['เที่ยว', 'โรงแรม', 'ที่พัก', 'ตั๋วเครื่องบิน']],
  ['travel', ['รถ', 'แท็กซี่', 'วิน', 'น้ำมัน', 'bts', 'mrt', 'grab', 'เดินทาง', 'ค่าทาง']],
  ['family', ['ค่าน้ำ', 'ค่าไฟ', 'ค่าเช่า', 'ค่าห้อง', 'ครอบครัว', 'พ่อแม่', 'ให้แม่', 'ให้พ่อ']],
  ['shopping', ['ซื้อ', 'ช้อป', 'เสื้อ', 'รองเท้า', 'lazada', 'shopee', 'เครื่องสำอาง']],
  ['food', ['ข้าว', 'กิน', 'อาหาร', 'กาแฟ', 'ชา', 'ขนม', 'น้ำ', 'หมูกระทะ', 'ชาบู', 'เครื่องดื่ม', 'มื้อ']],
]
const INCOME_WORDS = ['รับ', 'ได้เงิน', 'โอนเข้า', 'เงินเข้า', 'เข้า', 'ขายได้']
const UNITS: Record<string, number> = { ร้อย: 100, พัน: 1000, หมื่น: 10000, แสน: 100000, k: 1000 }

export function parseAmount(text: string): number {
  const m = text.replace(/,/g, '').match(/(\d+(?:\.\d{1,2})?)\s*(ร้อย|พัน|หมื่น|แสน|k)?/i)
  if (!m) return 0
  return Math.round(Number(m[1]) * (UNITS[(m[2] ?? '').toLowerCase()] ?? 1) * 100) / 100
}

export function parseVoice(text: string, categories: CategoryFull[], accounts: Account[]): VoiceDraft {
  const t = text.toLowerCase()
  const amount = parseAmount(t)
  const hit = KEYWORDS.find(([key, words]) => words.some((w) => t.includes(w)) && categories.some((c) => c.key === key))
  // a name the user chose wins over the built-in words; the longest one if several are said ("ค่าแมว" over "แมว")
  const own = categories.filter((c) => (c.custom || c.edited) && c.name.length > 1 && t.includes(c.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length)[0]
  const cat = own ?? (hit ? categories.find((c) => c.key === hit[0]) : undefined)
  const kind: Kind = cat ? cat.kind : INCOME_WORDS.some((w) => t.includes(w)) ? 'income' : 'expense'
  const acc = accounts.find((a) => t.includes(a.name.toLowerCase()))
  const title = text.replace(/\d[\d,.]*\s*(ร้อย|พัน|หมื่น|แสน|k)?/gi, '').replace(/บาท|จ่าย|รายจ่าย|รายรับ|รับ/g, '').replace(/\s+/g, ' ').trim()
  return { kind, amount, categoryKey: cat?.key ?? '', accountId: acc?.id ?? '', title: title.slice(0, 80) }
}
