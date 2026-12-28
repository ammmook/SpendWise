import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useMemo } from 'react'
import { compareMonths } from '../lib/compare'
import { useAuth } from '../lib/auth'
import { addMonths, baht, daysInMonth, monthLabel, todayISO } from '../lib/format'
import { Mukky } from './Mukky'
import { CatIcon } from './Ui'

const pctText = (p: number | null) => (p === null ? 'ใหม่' : `${Math.abs(p).toLocaleString('en-US', { maximumFractionDigits: 1 })}%`)

/** "เทียบกับเดือนก่อน" card for the summary page: same day span, expenses only. */
export function MonthCompare({ month }: { month: string }) {
  const { api } = useAuth()
  const prevMonth = addMonths(month, -1)
  const cur = useQuery({ queryKey: ['cmp-tx', month], queryFn: () => api.transactions({ month }) })
  const prev = useQuery({ queryKey: ['cmp-tx', prevMonth], queryFn: () => api.transactions({ month: prevMonth }) })
  const c = useMemo(() => (cur.data && prev.data ? compareMonths(month, todayISO(), cur.data, prev.data) : null), [cur.data, prev.data, month])
  if (!c) {
    // nothing spent last month in that span: say so instead of hiding the card
    const today = todayISO()
    if (!cur.data || !prev.data || month > today.slice(0, 7)) return null
    const upto = Math.min(month === today.slice(0, 7) ? Number(today.slice(8)) : 31, daysInMonth(prevMonth))
    return (
      <section className="sum-sec" aria-label="เทียบกับเดือนก่อน">
        <h2>เทียบกับเดือนก่อน</h2>
        <div className="cmp-card"><div className="cmp-head">
          <Mukky pose="face-smile" move size={72} />
          <div><b>ยังไม่มีข้อมูลให้เทียบ</b><small>{monthLabel(prevMonth)} ไม่มีรายจ่ายใน{upto === 1 ? 'วันที่ 1' : `ช่วงวันที่ 1–${upto}`}</small></div>
        </div></div>
      </section>
    )
  }

  const more = c.diff > 0, same = c.diff === 0
  const top = c.changes.slice(0, 2)
  return (
    <motion.section className="sum-sec" aria-label="เทียบกับเดือนก่อน" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <h2>เทียบกับเดือนก่อน</h2>
      <div className="cmp-card">
      <div className="cmp-head">
        <Mukky pose={same ? 'face-smile' : more ? 'face-worry' : 'face-joy'} move size={72} />
        <div>
          <b>{same ? 'จ่ายเท่ากับเดือนก่อน' : `จ่าย${more ? 'มากกว่า' : 'น้อยกว่า'}เดือนก่อน ${pctText(c.pct)}`}</b>
          <small>{!same && `${more ? 'เพิ่มขึ้น' : 'ลดลง'} ${baht(c.diff)} `}เทียบ{c.upto === 1 ? 'วันที่ 1' : `วันที่ 1–${c.upto}`} เท่ากัน</small>
        </div>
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
              <CatIcon k={x.icon} size={44} title="" />
              <span className="n">{x.name}</span>
              <span className={'chip ' + (x.pct === null ? '' : x.diff > 0 ? 'up' : 'down')}>{x.pct === null ? 'หมวดใหม่' : `${x.diff > 0 ? 'มากขึ้น' : 'น้อยลง'} ${pctText(x.pct)}`}</span>
              <span className={'v ' + (x.diff > 0 ? 'up' : 'down')}>{x.diff > 0 ? 'เพิ่ม' : 'ลด'} {baht(x.diff)}</span>
            </li>
          ))}
        </ul>
      )}
      </div>
    </motion.section>
  )
}
