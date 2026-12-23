import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useSearchParams } from 'react-router-dom'
import { CategoryMix } from '../components/Charts'
import { MonthCalendar } from '../components/MonthCalendar'
import { MonthCompare } from '../components/MonthCompare'
import { MonthStep } from '../components/MonthPicker'
import { MukkyCheer } from '../components/MukkyCheer'
import { useShell } from '../components/Shell'
import { Illustration, Money, Skeleton } from '../components/Ui'
import { useAuth } from '../lib/auth'
import { addMonths, baht, todayISO } from '../lib/format'

const STATS = [
  { k: 'income', label: 'รายรับสุทธิ', cls: 'mint', sign: 'income' },
  { k: 'expense', label: 'รายจ่าย', cls: 'pink', sign: 'expense' },
] as const

export function useMonthParam() {
  const [sp, setSp] = useSearchParams()
  const month = sp.get('m') && /^\d{4}-\d{2}$/.test(sp.get('m')!) ? sp.get('m')! : todayISO().slice(0, 7)
  return [month, (m: string) => setSp(m === todayISO().slice(0, 7) ? {} : { m }, { replace: true })] as const
}

export default function SummaryPage() {
  const { api } = useAuth()
  const { openAdd } = useShell()
  const [month, setMonth] = useMonthParam()
  const q = useQuery({ queryKey: ['summary', month], queryFn: () => api.summary(month), placeholderData: (d) => d })
  const s = q.data
  const lines = s ? [...(s.balance > 0 ? [`เหลือตั้ง ${baht(s.balance)}!`] : []), 'จั๊กจี้นะ!', ...(s.savings > 0 ? [`ออมแล้ว ${baht(s.savings)} เย้!`] : [])] : []

  return (
    <div className="page">
      <header className="mk-head">
        <div><small className="muted">ภาพรวมการเงิน</small><h1 className="title" style={{ margin: 0 }}>สรุปเดือน</h1></div>
        <MonthStep month={month} onPick={setMonth} />
      </header>

      {!s && <div className="stack"><Skeleton h={150} r={32} /><Skeleton h={90} r={24} /><Skeleton h={260} r={32} /></div>}

      {s?.empty && (
        <motion.div className="mk-state" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
          <Illustration /><h2>เดือนนี้ยังว่างอยู่เลย</h2><p>ยังไม่มีรายการในเดือนนี้ เริ่มจดรายการแรกกันเลย</p>
          <div className="acts"><button className="mk-btn dark" onClick={() => openAdd()}>เพิ่มรายการแรก</button>
            <button className="mk-btn soft" onClick={() => setMonth(addMonths(month, -1))}>ย้อนไปเดือนที่แล้ว</button></div>
        </motion.div>
      )}

      {s && !s.empty && (
        <>
          <div className="sum-top">
            <motion.section className="mk-hero2 sum" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} aria-label="คงเหลือ">
              <MukkyCheer on={month} pose="save" lines={lines} />
              <div className="mk-eyebrow">คงเหลือเดือนนี้</div>
              <div className={'mk-big' + (Math.abs(s.balance) >= 1e6 ? ' long' : '')}><Money value={s.balance} /></div>
              <div className="hero-end">
                <div className="hero-bar" role="progressbar" aria-valuenow={s.spentPercent} aria-valuemin={0} aria-valuemax={100} aria-label="สัดส่วนที่ใช้ไป">
                  <motion.i initial={{ width: 0 }} animate={{ width: `${Math.min(s.spentPercent, 100)}%` }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
                </div>
                <div className="f"><span>ใช้แล้ว {s.spentPercent}%</span><span>จากรายรับ {baht(s.income)}</span></div>
              </div>
            </motion.section>
            <div className="stats">
              {STATS.map((x, i) => (
                <motion.div key={x.k} className={'mk-stat ' + x.cls} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 * (i + 1) }}>
                  <div className="mk-stat-top">{x.label}</div>
                  <div className="mk-stat-num"><Money value={s[x.k]} signedKind={x.sign} /></div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="sum-two">
            <div className="sum-left">
              <MonthCalendar s={s} />
              <MonthCompare month={month} />
            </div>
            {s.byCategory.length > 0 && (
              <section className="sum-sec cats" aria-label="รายจ่ายแยกหมวด">
                <div className="mk-sec-h"><h2>แยกตามหมวด</h2><span className="muted">{s.byCategory.length} หมวด</span></div>
                <CategoryMix s={s} />
              </section>
            )}
          </div>
        </>
      )}
    </div>
  )
}
