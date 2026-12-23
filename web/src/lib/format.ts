const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
const MONTHS_LONG = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม']
const WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส']

export const baht = (n: number) =>
  '฿' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
/** +฿30.00 / -฿25.00 — income green, expense pink-red in the UI */
export const signed = (n: number, kind: 'income' | 'expense') => (kind === 'income' ? '+' : '-') + baht(n)

export const todayISO = () => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date())
  return p // en-CA gives YYYY-MM-DD
}
export const parseISO = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
export const toISO = (d: Date) => d.toISOString().slice(0, 10)
export const addDays = (iso: string, n: number) => { const d = parseISO(iso); d.setUTCDate(d.getUTCDate() + n); return toISO(d) }
export const monthOf = (iso: string) => iso.slice(0, 7)
export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  return d.toISOString().slice(0, 7)
}
export const dayShort = (iso: string) => { const d = parseISO(iso); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` }
export const monthLabel = (month: string) => { const [y, m] = month.split('-').map(Number); return `${MONTHS[m - 1]} ${y + 543}` }
export const monthLong = (month: string) => { const [y, m] = month.split('-').map(Number); return `${MONTHS_LONG[m - 1]} ${y + 543}` }
export const weekdayShort = (iso: string) => WEEKDAYS[parseISO(iso).getUTCDay()]
export const dayNum = (iso: string) => parseISO(iso).getUTCDate()
export const daysInMonth = (month: string) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate() }
export const MONTH_NAMES = MONTHS
/** Width of a big amount input, so the number stays centred with its ฿ sign as it grows. */
export const amountWidth = (v: string) => `${(Math.max(1, v.length) * 0.68 + 0.1).toFixed(2)}em`
