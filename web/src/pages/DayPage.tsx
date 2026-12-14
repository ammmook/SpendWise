import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import mascot from '../assets/mascot-coins.svg'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Illustration, Ico, Money, Ring, Skeleton } from '../components/Ui'
import { TransferRow } from '../components/TransferRow'
import { TxRow } from '../components/TxRow'
import { useShell } from '../components/Shell'
import { WeekStrip } from '../components/WeekStrip'
import { useToast } from '../components/Toast'
import { useAuth } from '../lib/auth'
import { useAccounts } from '../lib/accounts'
import { dayShort, monthLabel, todayISO } from '../lib/format'
import { useLedger } from '../lib/ledger'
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
  const { accounts } = useAccounts()
  const { transfers } = useLedger()
  const nameOf = (id: string) => accounts.find((a) => a.id === id)?.name
  const dayTransfers = transfers.filter((t) => t.date === date && nameOf(t.from) && nameOf(t.to))
  const sum = useQuery({ queryKey: ['summary', today.slice(0, 7)], queryFn: () => api.summary(today.slice(0, 7)), staleTime: 20_000 })
  const pct = sum.data && !sum.data.empty ? Math.min(sum.data.spentPercent, 100) : null
  const go = (to: string) => nav(`/day/${to}`)
  const restore = (t: Tx) => { toast.track(api.createTx({ categoryId: t.category.id, kind: t.kind, amount: t.amount, title: t.title, date: t.date, accountId: t.account?.id }), { loading: 'กำลังเอาคืน…', done: 'เอาคืนรายการแล้ว' }).then(() => qc.invalidateQueries(), () => {}) }
  const del = useMutation({
    mutationFn: (t: Tx) => toast.track(api.deleteTx(t.id), {
      loading: 'กำลังลบ…',
      done: { tone: 'info', text: `ลบ “${t.title || t.category.name}” แล้ว`, action: { label: 'เอาคืน', run: () => { restore(t) } } },
    }),
    onSuccess: () => { qc.invalidateQueries() },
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

          <section className="mk-hero2" aria-label="สรุปวัน">
            <i className="blob1" /><i className="blob2" />
            <span className="stk"><img src={mascot} alt="" /></span>
            <div className="t">
              <div className="mk-eyebrow">{date === today ? 'ใช้ไปวันนี้' : `ใช้ไปวันที่ ${dayShort(date)}`}</div>
              <div className="mk-big">{d ? <Money value={d.spent} /> : <Skeleton h={50} w={160} />}</div>
              {d && <div className="mk-chips"><span className="mk-delta">รับ +฿{d.income.toFixed(2)}</span><span className="mk-delta">อาหารเฉลี่ย/วัน ฿{d.foodAvgPerDay.toFixed(2)}</span></div>}
            </div>
          </section>

          <Link to="/summary" className="mk-teaser2">
            {pct !== null && <div className="mk-ring sm"><Ring pct={pct} size={56} r={22} sw={7} col="#14231c" track="rgba(20,35,28,.18)" /><div>{Math.round(pct)}%</div></div>}
            <div><small>คงเหลือเดือนนี้</small><b>{d ? <Money value={d.monthBalance} /> : '—'}</b></div>
            <span className="go" aria-label="ดูสรุปเดือน"><Ico n="right" size={22} /></span>
          </Link>
        </div>

        <section className="day-right" aria-label={`รายการวันที่ ${dayShort(date)}`}>
          <div className="mk-day"><span>{dayShort(date)}</span><span>{d ? `ใช้ ฿${d.spent.toFixed(2)}` : ''}</span></div>
          {!d && <div className="list-sk"><Skeleton h={64} /><Skeleton h={64} /><Skeleton h={64} /></div>}
          {d && d.items.length === 0 && dayTransfers.length === 0 && (
            <motion.div className="empty-day" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <Illustration /><b>วันนี้ยังไม่มีรายการ</b><p>แตะปุ่มด้านล่างเพื่อจดรายการแรกของวันได้เลย</p>
              <button className="mk-btn sm" onClick={() => openAdd({ date })}><Ico n="plus" size={18} />จดรายการ</button>
            </motion.div>
          )}
          {!!d && (d.items.length > 0 || dayTransfers.length > 0) && (
            <div className="mk-list">
              <AnimatePresence initial={false}>
                {d.items.map((t, i) => <TxRow key={t.id} tx={t} index={i} onOpen={editTx} onDelete={(x) => del.mutate(x)} />)}
              </AnimatePresence>
              {dayTransfers.map((t) => <TransferRow key={t.id} t={t} from={nameOf(t.from)!} to={nameOf(t.to)!} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
