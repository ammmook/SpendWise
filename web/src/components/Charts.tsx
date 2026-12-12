import { motion } from 'motion/react'
import { useState } from 'react'
import { baht, dayNum } from '../lib/format'
import type { MonthSummary } from '../lib/types'
import { Money } from './Ui'

export const CAT_COLOR: Record<string, string> = {
  food: 'var(--cat-food)', debt: 'var(--cat-debt)', saving: 'var(--cat-saving)', family: 'var(--cat-family)', travel: 'var(--cat-travel)',
  subscription: 'var(--cat-sub)', trip: 'var(--cat-trip)', shopping: 'var(--cat-shop)', other: 'var(--cat-other)',
}

export function Donut({ s }: { s: MonthSummary }) {
  const R = 78, C = 2 * Math.PI * R, GAP = 3
  let acc = 0
  return (
    <div className="mk-donut-wrap" role="img" aria-label={`รายจ่ายรวม ${baht(s.expense)} แยก ${s.byCategory.length} หมวด`}>
      <svg width="200" height="200" viewBox="0 0 200 200" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="100" cy="100" r={R} fill="none" stroke="var(--lilac-tint)" strokeWidth="26" />
        {s.byCategory.map((c, i) => {
          const len = Math.max((c.total / (s.expense || 1)) * C - GAP, 1), off = acc
          acc += (c.total / (s.expense || 1)) * C
          return (
            <motion.circle key={c.category.id} cx="100" cy="100" r={R} fill="none" stroke={CAT_COLOR[c.category.key]} strokeWidth="26" strokeLinecap="round"
              strokeDasharray={`${len} ${C}`} strokeDashoffset={-off}
              initial={{ strokeDasharray: `0 ${C}`, opacity: 0 }} animate={{ strokeDasharray: `${len} ${C}`, opacity: 1 }}
              transition={{ delay: 0.08 * i, duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
          )
        })}
      </svg>
      <div className="mk-donut-c"><small>รายจ่ายรวม</small><b><Money value={s.expense} /></b></div>
    </div>
  )
}

export function DailyBars({ s }: { s: MonthSummary }) {
  const days = s.daily.slice(0, Math.max(s.daysElapsed, 1))
  const shown = days.slice(-7)
  const max = Math.max(...shown.map((d) => d.expense), 1)
  const topIdx = shown.reduce((m, d, i) => (d.expense > shown[m].expense ? i : m), 0)
  const [active, setActive] = useState<number | null>(null)
  return (
    <div>
      <div className="mk-bars" role="img" aria-label="รายจ่ายรายวัน 7 วันล่าสุด">
        {shown.map((d, i) => (
          <button key={d.date} className={'mk-bar' + (i === (active ?? topIdx) ? ' hi' : '')} onClick={() => setActive(i)}
            aria-label={`วันที่ ${dayNum(d.date)} ใช้ ${baht(d.expense)}`}>
            {i === (active ?? topIdx) && <b>{baht(d.expense)}</b>}
            <motion.i initial={{ height: 6 }} animate={{ height: `${Math.max((d.expense / max) * 100, 5)}%` }}
              transition={{ delay: 0.05 * i, type: 'spring', stiffness: 160, damping: 18 }} />
          </button>
        ))}
      </div>
      <div className="mk-bar-x">{shown.map((d) => <span key={d.date}>{dayNum(d.date)}</span>)}</div>
    </div>
  )
}
