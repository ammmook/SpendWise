import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { baht } from '../lib/format'
import { PLAN_SPLIT, planSalary } from '../lib/salaryPlan'
import { Sheet } from './Sheet'
import { useToast } from './Toast'
import { CatIcon, Ico, Skeleton } from './Ui'

const PARTS = [
  { k: 'needs', art: 'family', label: 'จำเป็น', hint: 'ที่พัก อาหาร เดินทาง ค่าน้ำไฟ หนี้', col: 'var(--pink)', tint: 'var(--shell)' },
  { k: 'wants', art: 'shopping', label: 'อยากได้', hint: 'ช้อปปิ้ง เที่ยว บันเทิง ให้รางวัลตัวเอง', col: 'var(--yellow)', tint: 'var(--butter)' },
  { k: 'savings', art: 'saving', label: 'ออม', hint: 'เงินสำรองฉุกเฉิน ลงทุน เป้าหมายอนาคต', col: 'var(--mint)', tint: 'var(--mist)' },
] as const

function Plan({ salary }: { salary: number }) {
  const p = planSalary(salary)
  const R = 66, C = 2 * Math.PI * R, GAP = 4
  let acc = 0
  return (
    <div className="sp-plan" aria-live="polite">
      <div className="duo">
      <div>
      <p className="sp-lead">ตามสูตร 50-30-20 เงินเดือน <b>{baht(p.salary)}</b> คุณควรแบ่งดังนี้</p>
      <div className="sp-donut" role="img" aria-label={`จำเป็น ${baht(p.needs)} อยากได้ ${baht(p.wants)} ออม ${baht(p.savings)}`}>
        <svg width="220" height="220" viewBox="0 0 160 160" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="80" cy="80" r={R} fill="none" stroke="var(--shell)" strokeWidth="20" />
          {PARTS.map((x, i) => {
            const len = (PLAN_SPLIT[x.k] / 100) * C, off = acc
            acc += len
            return <motion.circle key={x.k} cx="80" cy="80" r={R} fill="none" stroke={x.col} strokeWidth="20" strokeDashoffset={-off}
              initial={{ strokeDasharray: `0 ${C}` }} animate={{ strokeDasharray: `${len - GAP} ${C}` }} transition={{ delay: 0.1 * i, duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
          })}
        </svg>
        <div className="sp-donut-c"><small>ออมเดือนละ</small><b className={baht(p.savings).length > 10 ? 'long' : ''}>{baht(p.savings)}</b></div>
      </div>
      </div>
      <div className="sp-rows">
        {PARTS.map((x, i) => (
          <motion.div key={x.k} className="sp-row" style={{ background: x.tint }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.06 }}>
            <CatIcon k={x.art} size={60} title={x.label} />
            <div className="sp-txt"><b>{x.label} {PLAN_SPLIT[x.k]}%</b><small>{x.hint}</small></div>
            <div className="sp-amt">{baht(p[x.k])}</div>
          </motion.div>
        ))}
      </div>
      </div>
      <p className="mk-note">เดือนนี้ใช้จ่ายได้ประมาณวันละ <b>{baht(p.perDay)}</b> (จำเป็น + อยากได้) ที่เหลือเก็บเข้ากระปุกเลย</p>
    </div>
  )
}

export function SalaryPlanner() {
  const { api } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const saved = me.data?.salary ?? 0
  const [open, setOpen] = useState(false)
  const [val, setVal] = useState('')
  const n = Number(val)
  const change = (v: string) => /^\d{0,9}(\.\d{0,2})?$/.test(v) && setVal(v)
  const save = useMutation({
    mutationFn: (salary: number) => toast.track(api.updateMe({ salary }), { loading: 'กำลังบันทึกเงินเดือน…', done: 'บันทึกเงินเดือนแล้ว' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['me'] }); setOpen(false) },
  })
  if (me.isPending) return <section className="mk-card2 sp-card" aria-busy="true"><Skeleton h={72} r={24} /></section>
  const p = planSalary(saved)
  return (
    <>
      {/* collapsed entry: tap to open the planner */}
      <motion.button type="button" className="sp-entry" onClick={() => { setVal(saved ? String(saved) : ''); setOpen(true) }} whileTap={{ scale: 0.98 }} aria-label="วางแผนเงินเดือนสูตร 50-30-20">
        <CatIcon k="salary" size={84} title="เงินเดือน" />
        <span className="sp-entry-t">
          <b>วางแผนเงินเดือน</b>
          <small>{saved ? `เงินเดือน ${baht(saved)} · ออมเดือนละ ${baht(p.savings)}` : 'แตะเพื่อกรอกเงินเดือน แล้วดูสูตร 50-30-20'}</small>
        </span>
        <Ico n="right" size={24} />
      </motion.button>

      <Sheet open={open} onClose={() => setOpen(false)} title="วางแผนเงินเดือน" kind={n > 0 ? 'wide' : ''}>
        <form className="sheet-body" onSubmit={(e) => { e.preventDefault(); n > 0 && save.mutate(n) }}>
          <div><h2 className="title" style={{ margin: 0 }}>วางแผนเงินเดือน</h2><span className="muted">สูตร 50-30-20</span></div>
          <div className="mk-field">
            <label htmlFor="salary">เงินเดือนของคุณ (บาท)</label>
            <div className="mk-input sp-input"><span>฿</span><input id="salary" inputMode="decimal" value={val} placeholder="เช่น 30000" autoFocus onChange={(e) => change(e.target.value)} /></div>
          </div>
          {n > 0 ? <Plan salary={n} /> : <div className="sp-empty"><CatIcon k="salary" size={170} title="" /><p>กรอกเงินเดือน แล้วเราจะคำนวณให้ว่าควรใช้และออมเท่าไหร่</p></div>}
          <button className="mk-btn wide" disabled={!(n > 0) || n === saved || save.isPending}>{save.isPending ? 'กำลังบันทึก…' : n === saved && saved ? 'บันทึกแล้ว' : 'บันทึกเลย'}</button>
        </form>
      </Sheet>
    </>
  )
}
