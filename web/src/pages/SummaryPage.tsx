import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CAT_COLOR, DailyBars, Donut } from '../components/Charts'
import { MonthPicker } from '../components/MonthPicker'
import { useShell } from '../components/Shell'
import { CatIcon, Illustration, Ico, Money, Skeleton } from '../components/Ui'
import { useAuth } from '../lib/auth'
import { addMonths, baht, monthLabel, todayISO } from '../lib/format'

const STATS = [
  { k: 'income', label: 'รายรับสุทธิ', cls: 'mint', icon: 'plus', sign: 'income' },
  { k: 'expense', label: 'รายจ่าย', cls: 'pink', icon: 'list', sign: 'expense' },
  { k: 'savings', label: 'เงินออม', cls: 'sky', icon: 'wallet', sign: undefined },
  { k: 'taxWithheld', label: 'ภาษีที่ถูกหัก', cls: 'violet', icon: 'tag', sign: undefined },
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
  const [picker, setPicker] = useState(false)
  const q = useQuery({ queryKey: ['summary', month], queryFn: () => api.summary(month), placeholderData: (d) => d })
  const s = q.data

  return (
    <div className="page">
      <header className="mk-head">
        <div><small className="muted">ภาพรวมการเงิน</small><h1 className="title" style={{ margin: 0 }}>สรุปเดือน</h1></div>
        <button className="mk-month" onClick={() => setPicker(true)} aria-label={`เลือกเดือน ${monthLabel(month)}`}>{monthLabel(month)}<Ico n="down" size={18} /></button>
      </header>

      {!s && <div className="stack"><Skeleton h={150} r={32} /><Skeleton h={90} r={24} /><Skeleton h={260} r={32} /></div>}

      {s?.empty && (
        <motion.div className="mk-state" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
          <Illustration /><h2>เดือนนี้ยังว่างอยู่เลย</h2><p>ยังไม่มีรายการในเดือนนี้ เริ่มจดรายการแรกกันเลย</p>
          <div className="acts"><button className="mk-btn wide" onClick={() => openAdd()}>เพิ่มรายการแรก</button>
            <button className="mk-btn ghost wide" onClick={() => setMonth(addMonths(month, -1))}>ย้อนไปเดือนที่แล้ว</button></div>
        </motion.div>
      )}

      {s && !s.empty && (
        <div className="sum-grid">
          <motion.section className="mk-hero" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} aria-label="คงเหลือ">
            <div className="mk-hero-top"><div className="mk-hero-label">คงเหลือเดือนนี้</div></div>
            <div className="mk-hero-num"><Money value={s.balance} /></div>
            <div className="mk-prog" role="progressbar" aria-valuenow={s.spentPercent} aria-valuemin={0} aria-valuemax={100} aria-label="สัดส่วนที่ใช้ไป">
              <motion.i initial={{ width: 0 }} animate={{ width: `${Math.min(s.spentPercent, 100)}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
            </div>
            <div className="mk-hero-foot"><span>ใช้ไป {s.spentPercent}%</span><span>{s.budget ? `งบ ${baht(s.budget)}` : 'ยังไม่ตั้งงบ'}</span></div>
          </motion.section>

          <div className="mk-grid2 stats">
            {STATS.map((x, i) => (
              <motion.div key={x.k} className={'mk-stat ' + x.cls} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 * (i + 1) }}>
                <div className="mk-stat-top"><Ico n={x.icon} size={18} />{x.label}</div>
                <div className="mk-stat-num"><Money value={s[x.k]} signedKind={x.sign} /></div>
              </motion.div>
            ))}
          </div>

          <motion.div className="mk-pill avg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
            <Ico n="chart" size={22} /><div><small>ค่าเฉลี่ยต่อวัน ({s.daysElapsed} วัน)</small><b><Money value={s.avgPerDay} /></b></div>
          </motion.div>

          <section className="mk-card donut-card" aria-label="รายจ่ายแยกหมวด">
            <div className="mk-sec-h"><h2>แยกตามหมวด</h2><span className="muted">{s.byCategory.length} หมวด</span></div>
            <Donut s={s} />
            <div className="mk-leg">
              {s.byCategory.map((c, i) => (
                <motion.div key={c.category.id} className="mk-leg-row" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.04 }}>
                  <CatIcon k={c.category.key} size={40} />
                  <div><div className="mk-leg-n">{c.category.name}</div>
                    <div className="mk-leg-bar"><motion.i style={{ background: CAT_COLOR[c.category.key] }} initial={{ width: 0 }} animate={{ width: `${c.percent}%` }} transition={{ delay: 0.3 + i * 0.04, duration: 0.7 }} /></div></div>
                  <div className="mk-leg-v">{baht(c.total)}<small>{c.percent}%</small></div>
                </motion.div>
              ))}
            </div>
          </section>

          <section className="mk-card bars-card" aria-label="รายจ่ายรายวัน">
            <div className="mk-sec-h"><h2>รายวัน</h2><span className="muted">แตะแท่งเพื่อดูยอด</span></div>
            <DailyBars s={s} />
          </section>
        </div>
      )}
      <MonthPicker open={picker} month={month} onPick={setMonth} onClose={() => setPicker(false)} />
    </div>
  )
}
