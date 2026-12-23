import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MukkyCheer } from '../components/MukkyCheer'
import { Illustration, Ico, Money, Skeleton } from '../components/Ui'
import { TransferRow } from '../components/TransferRow'
import { TxRow } from '../components/TxRow'
import { useShell } from '../components/Shell'
import { WeekStrip } from '../components/WeekStrip'
import { useToast } from '../components/Toast'
import { useAuth } from '../lib/auth'
import { useAccounts } from '../lib/accounts'
import { baht, dayShort, monthLabel, todayISO } from '../lib/format'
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
  const go = (to: string) => nav(`/day/${to}`)
  const restore = (t: Tx) => { toast.track(api.createTx({ categoryId: t.category.id, kind: t.kind, amount: t.amount, title: t.title, date: t.date, accountId: t.account?.id }), { loading: 'กำลังเอาคืน…', done: 'เอาคืนรายการแล้ว' }).then(() => qc.invalidateQueries(), () => {}) }
  const del = useMutation({
    mutationFn: (t: Tx) => toast.track(api.deleteTx(t.id), {
      loading: 'กำลังลบ…',
      done: { tone: 'info', text: `ลบ “${t.title || t.category.name}” แล้ว`, action: { label: 'เอาคืน', run: () => { restore(t) } } },
    }),
    onSuccess: () => { qc.invalidateQueries() },
  })

  const empty = !!d && d.items.length === 0 && dayTransfers.length === 0
  const bigDay = !!d && d.spent > 500
  const lines = bigDay ? [`${date === today ? 'วันนี้' : 'วันนั้น'}จ่ายก้อนใหญ่เลยนะ`]
    : d && !d.items.length ? ['มาจดรายการแรกกัน!']
    : [d ? `จดแล้ว ${d.items.length} รายการ เก่งมาก!` : 'รอแป๊บนะ', 'จั๊กจี้นะ!', 'จดทุกวัน เดี๋ยวก็รวย']

  return (
    <div className="page">
      <header className="mk-head">
        <div className="mk-hello"><div><small>สวัสดี {me.data?.displayName ?? ''}</small><h1 className="title" style={{ margin: 0 }}>รายวัน</h1></div></div>
        <Link className="mk-month" to="/summary" aria-label="ไปหน้าสรุปเดือน">{monthLabel(date.slice(0, 7))}<Ico n="right" size={18} /></Link>
      </header>

      <WeekStrip selected={date} onSelect={go} />

      <div className="day-grid">
        <div className="day-left">
          <section className="mk-hero2" aria-label="สรุปวัน">
            <MukkyCheer on={date} pose={bigDay ? 'worry' : d && !d.items.length ? 'wave' : 'save'} lines={lines} />
            <div className="mk-eyebrow">{date === today ? 'ใช้ไปวันนี้' : `ใช้ไปวันที่ ${dayShort(date)}`}</div>
            <div className="mk-big">{d ? <Money value={d.spent} /> : <Skeleton h={50} w={160} />}</div>
            <Link to="/summary" className="hero-left"><span>คงเหลือเดือนนี้ <b>{d ? <Money value={d.monthBalance} /> : '—'}</b></span><Ico n="right" size={20} /></Link>
          </section>
          <div className="mk-grid2">
            <div className="mk-stat mint"><div className="mk-stat-top">รายรับของวัน</div><div className="mk-stat-num">{d ? (d.income > 0 ? '+' : '') + baht(d.income) : '—'}</div></div>
            <div className="mk-stat food"><div className="mk-stat-top">อาหารเฉลี่ย/วัน</div><div className="mk-stat-num">{d ? baht(d.foodAvgPerDay) : '—'}</div></div>
          </div>
        </div>

        <section className="day-right" aria-label={`รายการวันที่ ${dayShort(date)}`}>
          {!empty && <div className="day-h"><h2>รายการวันที่ {dayShort(date)}</h2><Link to={`/transactions?m=${date.slice(0, 7)}`}>ดูทั้งหมด</Link></div>}
          {!d && <div className="list-sk"><Skeleton h={64} /><Skeleton h={64} /><Skeleton h={64} /></div>}
          {empty && (
            <motion.div className="empty-day" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <Illustration /><b>{date === today ? 'วันนี้' : `วันที่ ${dayShort(date)} `}ยังไม่มีรายการ</b><p>แตะปุ่มด้านล่างเพื่อจดรายการแรกของวันได้เลย</p>
              <button className="mk-btn dark" onClick={() => openAdd({ date })}><Ico n="plus" size={18} />จดรายการ</button>
            </motion.div>
          )}
          {!!d && !empty && (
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
