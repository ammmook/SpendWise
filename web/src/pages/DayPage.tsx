import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Illustration, Ico, Money, Skeleton } from '../components/Ui'
import { TxRow } from '../components/TxRow'
import { useShell } from '../components/Shell'
import { WeekStrip } from '../components/WeekStrip'
import { useToast } from '../components/Toast'
import { useAuth } from '../lib/auth'
import { dayShort, monthLabel, todayISO } from '../lib/format'
import type { Tx } from '../lib/types'

export default function DayPage() {
  const { api } = useAuth()
  const { date: p } = useParams()
  const nav = useNavigate()
  const qc = useQueryClient()
  const toast = useToast()
  const { openAdd, editTx } = useShell()
  const today = todayISO()
  const date = p && /^\d{4}-\d{2}-\d{2}$/.test(p) ? p : today
  const q = useQuery({ queryKey: ['day', date], queryFn: () => api.day(date), placeholderData: (d) => d })
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const d = q.data
  const go = (to: string) => nav(`/day/${to}`)
  const del = useMutation({
    mutationFn: (t: Tx) => api.deleteTx(t.id),
    onSuccess: (_r, t) => {
      qc.invalidateQueries()
      toast({ tone: 'info', text: `ลบ “${t.title || t.category.name}” แล้ว`, action: { label: 'เอาคืน', run: () => api.createTx({ categoryId: t.category.id, kind: t.kind, amount: t.amount, title: t.title, date: t.date, taxWithheld: t.taxWithheld }).then(() => qc.invalidateQueries()) } })
    },
  })

  return (
    <div className="page">
      <header className="mk-head">
        <div className="mk-hello"><div><small>สวัสดี {me.data?.displayName ?? ''}</small><h1 className="title" style={{ margin: 0 }}>รายวัน</h1></div></div>
        <Link className="mk-month" to="/summary" aria-label="ไปหน้าสรุปเดือน">{monthLabel(date.slice(0, 7))}<Ico n="down" size={18} /></Link>
      </header>

      <div className="day-grid">
        <div className="day-left">
          <WeekStrip selected={date} onSelect={go} />

          <section className="mk-hero" aria-label="สรุปวัน">
            <div className="mk-hero-label">{date === today ? 'ใช้ไปวันนี้' : `ใช้ไปวันที่ ${dayShort(date)}`}</div>
            <div className="mk-hero-num">{d ? <Money value={d.spent} /> : <Skeleton h={50} w={160} />}</div>
            {d && <div className="mk-hero-foot" style={{ marginTop: 14 }}><span>รายรับของวัน +{`฿${d.income.toFixed(2)}`}</span><span>อาหารเฉลี่ย/วัน ฿{d.foodAvgPerDay.toFixed(2)}</span></div>}
          </section>

          <Link to="/summary" className="mk-teaser">
            <Ico n="wallet" size={24} />
            <div><small>คงเหลือเดือนนี้</small><b>{d ? <Money value={d.monthBalance} /> : '—'}</b></div>
            <span className="mk-link">ดูสรุป <Ico n="right" size={16} /></span>
          </Link>
        </div>

        <section className="day-right" aria-label={`รายการวันที่ ${dayShort(date)}`}>
          <div className="mk-day"><span>{dayShort(date)}</span><span>{d ? `ใช้ ฿${d.spent.toFixed(2)}` : ''}</span></div>
          {!d && <div className="list-sk"><Skeleton h={64} /><Skeleton h={64} /><Skeleton h={64} /></div>}
          {d && d.items.length === 0 && (
            <motion.div className="empty-day" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <Illustration /><b>วันนี้ยังไม่มีรายการ</b><p>แตะปุ่มด้านล่างเพื่อจดรายการแรกของวันได้เลย</p>
              <button className="mk-btn sm" onClick={() => openAdd({ date })}><Ico n="plus" size={18} />จดรายการ</button>
            </motion.div>
          )}
          <AnimatePresence initial={false}>
            {d?.items.map((t, i) => <TxRow key={t.id} tx={t} index={i} onOpen={editTx} onDelete={(x) => del.mutate(x)} />)}
          </AnimatePresence>
        </section>
      </div>
    </div>
  )
}
