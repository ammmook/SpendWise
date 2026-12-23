import { Link } from 'react-router-dom'
import { dayNum, daysInMonth, parseISO, todayISO } from '../lib/format'
import type { MonthSummary } from '../lib/types'

const WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส']

const compact = (n: number) => { const r = Math.round(n); return r >= 1000 ? (r % 1000 === 0 ? `${r / 1000}k` : `${(r / 1000).toFixed(1)}k`) : `${r}` }
export { compact }

/** Today is ink. More in than out is green, a day of ฿2,000 or more is deep red, any other spending is light red. */
const shade = (d?: { income: number; expense: number }) => (!d ? '' : d.income > d.expense ? ' plus' : d.expense >= 2000 ? ' hot' : d.expense ? ' has' : '')

export function MonthCalendar({ s }: { s: MonthSummary }) {
  const total = daysInMonth(s.month)
  const offset = parseISO(`${s.month}-01`).getUTCDay()
  const today = todayISO()
  const byDate = new Map(s.daily.map((d) => [d.date, d]))
  const cells: (string | null)[] = Array.from<string | null>({ length: offset }).fill(null)
    .concat(Array.from({ length: total }, (_, i) => `${s.month}-${String(i + 1).padStart(2, '0')}`))

  return (
    <section className="sum-sec" aria-label="ปฏิทินรายวัน">
      <div className="mk-sec-h"><h2>ปฏิทิน</h2><span className="muted">แตะวันเพื่อดูรายการ</span></div>
      <div className="mk-cal-wd">{WEEKDAYS.map((w) => <span key={w}>{w}</span>)}</div>
      <div className="mk-cal-grid">
        {cells.map((date, i) => {
          if (!date) return <i key={`e${i}`} className="mk-cal-cell empty" aria-hidden="true" />
          const d = byDate.get(date)
          const label = `วันที่ ${dayNum(date)}` + (d?.income ? ` รายรับ ${d.income}` : '') + (d?.expense ? ` รายจ่าย ${d.expense}` : '')
          return (
            <Link key={date} to={`/day/${date}`} className={'mk-cal-cell' + (date === today ? ' today' : shade(d))} aria-label={label}>
              <small>{dayNum(date)}</small>
              {!!d?.income && <b className="in">+{compact(d.income)}</b>}
              {!!d?.expense && <b className="ex">-{compact(d.expense)}</b>}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
