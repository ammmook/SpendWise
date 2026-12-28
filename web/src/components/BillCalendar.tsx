import { useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { categoryArt } from '../lib/categoryArt'
import { brandIcon } from '../lib/brandIcon'
import { addMonths, baht, dayNum, daysInMonth, monthLong, monthOf, parseISO, todayISO } from '../lib/format'
import { dueIn } from '../lib/recurringDates'
import type { RecurringRule } from '../lib/types'
import { PageCurl } from './PageCurl'
import { Ico } from './Ui'

const WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส']

/** The service's own app icon; anything we have no icon for (rent, instalments) keeps its category picture. */
export function BillIcon({ title, icon, size }: { title: string; icon: string; size?: number }) {
  const brand = brandIcon(title)
  const art = categoryArt(icon)
  return <img className={'bill-ic' + (brand ? '' : ' cat')} src={brand ?? art.src} width={size} height={size} alt="" draggable={false} style={brand ? undefined : { background: art.tint }} />
}

/** One month's sheet. */
function Leaf({ rules, month, day, onDay, catIcon, hidden }: { rules: RecurringRule[]; month: string; day: number | null; onDay: (d: number | null) => void; catIcon: (id: string) => string; hidden?: boolean }) {
  const today = todayISO()
  const count = daysInMonth(month)
  const lead = parseISO(`${month}-01`).getUTCDay()
  const before = daysInMonth(addMonths(month, -1))
  const byDay = new Map<number, RecurringRule[]>()
  for (const r of rules) { const d = dayNum(dueIn(r.day, month)); byDay.set(d, [...(byDay.get(d) ?? []), r]) }
  const [name, year] = monthLong(month).split(' ')
  return (
    <div className="bill-leaf" inert={hidden}>
      <div className="bill-arrows" aria-hidden="true"><Ico n="left" size={24} className={month <= monthOf(today) ? 'off' : ''} /><Ico n="right" size={24} /></div>
      <h3>{name} <span>{year}</span></h3>
      <div className="bill-grid bill-wd" aria-hidden="true">{WEEKDAYS.map((w) => <span key={w}>{w}</span>)}</div>
      <div className="bill-grid">
        {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} className="bill-day out" aria-hidden="true">{before - lead + i + 1}</span>)}
        {Array.from({ length: count }, (_, i) => i + 1).map((d) => {
          const due = byDay.get(d)
          const now = `${month}-${String(d).padStart(2, '0')}` === today
          if (!due) return <span key={d} className={'bill-day' + (now ? ' now' : '')} aria-current={now ? 'date' : undefined}><b>{d}</b></span>
          const names = due.map((r) => `${r.title || 'ไม่มีชื่อ'} ${baht(r.amount)}`).join(', ')
          return (
            <button type="button" key={d} className={'bill-day due' + (now ? ' now' : '')} aria-pressed={day === d} aria-label={`วันที่ ${d} ${names}`} title={names} onClick={() => onDay(day === d ? null : d)}>
              <span className={'bill-pile' + (due.length > 1 ? ' many' : '')}>
                {due.slice(0, 2).reverse().map((r) => <BillIcon key={r.id} title={r.title} icon={catIcon(r.categoryId)} />)}
                {due.length > 2 && <em>+{due.length - 2}</em>}
                <b>{d}</b>
              </span>
            </button>
          )
        })}
        {Array.from({ length: 42 - lead - count }, (_, i) => <span key={`a${i}`} className="bill-day out" aria-hidden="true">{i + 1}</span>)}
      </div>
    </div>
  )
}

/** Wall calendar of the month's bills: each due day shows who gets paid. `rules` are the active expenses only. */
export function BillCalendar({ rules, month, onMonth, day, onDay, catIcon }: {
  rules: RecurringRule[]; month: string; onMonth: (m: string) => void
  day: number | null; onDay: (d: number | null) => void; catIcon: (id: string) => string
}) {
  const today = todayISO()
  const still = useReducedMotion()
  const [was, setWas] = useState(month)
  const [turn, setTurn] = useState<{ from: string; dir: 1 | -1 } | null>(null) // the sheet being turned right now
  if (was !== month) { setWas(month); setTurn(still ? null : { from: was, dir: month > was ? 1 : -1 }) }
  const leaf = { rules, day, onDay, catIcon }
  const total = rules.reduce((n, r) => n + r.amount, 0)
  const [name] = monthLong(turn ? turn.from : month).split(' ') // changes once the sheet is down

  return (
    <section className="bill" aria-label="ปฏิทินรายจ่ายประจำ">
      <div className="bill-sum"><b>{baht(total)}</b><span aria-live="polite"><span key={name}>ต้องจ่ายเดือน{name}</span></span></div>
      <div className={'bill-cal' + (turn ? ' turning' : '')}>
        <div className="bill-rings" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
        <div className="bill-nav">
          <button type="button" onClick={() => onMonth(addMonths(month, -1))} disabled={month <= monthOf(today)} aria-label="เดือนก่อนหน้า" />
          <button type="button" onClick={() => onMonth(addMonths(month, 1))} aria-label="เดือนถัดไป" />
        </div>
        <div className="bill-leaves">
          <Leaf {...leaf} month={turn?.dir === -1 ? turn.from : month} hidden={turn?.dir === -1} />
        </div>
        {turn && <PageCurl key={`${turn.from}>${month}`} back={turn.dir < 0} onDone={() => setTurn(null)}><Leaf {...leaf} month={turn.dir > 0 ? turn.from : month} hidden /></PageCurl>}
      </div>
    </section>
  )
}
