import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useMemo } from 'react'
import { compareMonths } from '../lib/compare'
import { useAuth } from '../lib/auth'
import { addMonths, baht, monthLabel, todayISO } from '../lib/format'
import { CatIcon } from './Ui'

const pctText = (p: number | null) => (p === null ? 'ใหม่' : `${Math.abs(p).toLocaleString('en-US', { maximumFractionDigits: 1 })}%`)

/** "เทียบกับเดือนก่อน" card for the summary page: same day span, expenses only. */
export function MonthCompare({ month }: { month: string }) {
  const { api } = useAuth()
  const prevMonth = addMonths(month, -1)
  const cur = useQuery({ queryKey: ['cmp-tx', month], queryFn: () => api.transactions({ month }) })
  const prev = useQuery({ queryKey: ['cmp-tx', prevMonth], queryFn: () => api.transactions({ month: prevMonth }) })
  const c = useMemo(() => (cur.data && prev.data ? compareMonths(month, todayISO(), cur.data, prev.data) : null), [cur.data, prev.data, month])
  if (!c) return null

  const more = c.diff > 0, same = c.diff === 0
  const top = c.changes.slice(0, 2)
  return (
    <motion.section className="mk-card2 mk-card cmp-card" aria-label="เทียบกับเดือนก่อน" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <div className="mk-sec-h"><h2>เทียบกับเดือนก่อน</h2><span className="muted">{c.upto === 1 ? 'วันที่ 1' : `วันที่ 1–${c.upto}`}</span></div>
      <div className={'cmp-head ' + (same ? 'same' : more ? 'up' : 'down')}>
        <b>{same ? 'จ่ายเท่ากับเดือนก่อน' : `จ่าย${more ? 'มากกว่า' : 'น้อยกว่า'}เดือนก่อน ${pctText(c.pct)}`}</b>
        {!same && <small>{more ? 'เพิ่มขึ้น' : 'ลดลง'} {baht(c.diff)}</small>}
      </div>
      <div className="cmp-bars" aria-label={`${monthLabel(month)} ${baht(c.cur)} เทียบ ${monthLabel(prevMonth)} ${baht(c.prev)}`}>
        {([[month, c.cur, 'cur'], [prevMonth, c.prev, 'prev']] as const).map(([m, v, k], i) => (
          <div key={k} className="cmp-bar-row">
            <span>{monthLabel(m)}</span>
            <div className="cmp-track"><motion.i className={k} initial={{ width: 0 }} animate={{ width: `${Math.max((v / Math.max(c.cur, c.prev)) * 100, 2)}%` }} transition={{ delay: 0.1 + i * 0.08, duration: 0.6 }} /></div>
            <b>{baht(v)}</b>
          </div>
        ))}
      </div>
      {top.length > 0 && (
        <ul className="cmp-list">
          {top.map((x) => (
            <li key={x.key}>
              <CatIcon k={x.key} size={36} />
              <span className="n">{x.name}</span>
              <span className={'chip ' + (x.diff > 0 ? 'up' : 'down')}>{x.pct === null ? 'หมวดใหม่' : `${x.diff > 0 ? 'มากขึ้น' : 'น้อยลง'} ${pctText(x.pct)}`}</span>
              <span className="v">{x.diff > 0 ? '+' : '−'}{baht(x.diff)}</span>
            </li>
          ))}
        </ul>
      )}
    </motion.section>
  )
}
