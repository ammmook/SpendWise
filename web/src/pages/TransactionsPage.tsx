import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence } from 'motion/react'
import { useMemo, useState } from 'react'
import { MonthPicker } from '../components/MonthPicker'
import { Mukky } from '../components/Mukky'
import { useShell } from '../components/Shell'
import { useToast } from '../components/Toast'
import { TxRow } from '../components/TxRow'
import { categoryArt } from '../lib/categoryArt'
import { CatIcon, Illustration, Ico, Seg, Skeleton } from '../components/Ui'
import { useAuth } from '../lib/auth'
import { baht, dayShort, monthLabel } from '../lib/format'
import type { Kind, Tx } from '../lib/types'
import { useMonthParam } from './SummaryPage'

export default function TransactionsPage() {
  const { api } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const { openAdd, editTx } = useShell()
  const [month, setMonth] = useMonthParam()
  const [picker, setPicker] = useState(false)
  const [kind, setKind] = useState<Kind | ''>('')
  const [cat, setCat] = useState('')
  const [text, setText] = useState('')
  const [debounced, setDebounced] = useState('')
  const cats = useQuery({ queryKey: ['cats'], queryFn: api.categories, staleTime: Infinity })
  const q = useQuery({ queryKey: ['tx', month, kind, cat, debounced], queryFn: () => api.transactions({ month, kind, category: cat, q: debounced }), placeholderData: (d) => d })
  const restore = (t: Tx) => { toast.track(api.createTx({ categoryId: t.category.id, kind: t.kind, amount: t.amount, title: t.title, date: t.date, accountId: t.account?.id }), { loading: 'กำลังเอาคืน…', done: 'เอาคืนรายการแล้ว' }).then(() => qc.invalidateQueries(), () => {}) }
  const del = useMutation({
    mutationFn: (t: Tx) => toast.track(api.deleteTx(t.id), {
      loading: 'กำลังลบ…',
      done: { tone: 'info', text: `ลบ “${t.title || t.category.name}” แล้ว`, action: { label: 'เอาคืน', run: () => { restore(t) } } },
    }),
    onSuccess: () => { qc.invalidateQueries() },
  })
  const onText = (v: string) => { setText(v); clearTimeout((onText as unknown as { t?: number }).t); (onText as unknown as { t?: number }).t = window.setTimeout(() => setDebounced(v), 220) }

  const groups = useMemo(() => {
    const m = new Map<string, Tx[]>()
    q.data?.forEach((t) => m.set(t.date, [...(m.get(t.date) ?? []), t]))
    return [...m.entries()]
  }, [q.data])
  const totals = useMemo(() => ({
    in: q.data?.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0) ?? 0,
    out: q.data?.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0) ?? 0,
  }), [q.data])
  const topCats = useMemo(() => {
    const m = new Map<string, { key: string; icon: string; name: string; total: number }>()
    q.data?.forEach((t) => { if (t.kind === 'expense') m.set(t.category.id, { ...t.category, total: (m.get(t.category.id)?.total ?? 0) + t.amount }) })
    return [...m.values()].sort((a, b) => b.total - a.total).slice(0, 5)
  }, [q.data])
  const filtered = !!(debounced || kind || cat)
  const clear = () => { setText(''); setDebounced(''); setKind(''); setCat('') }
  const visibleCats = (cats.data ?? []).filter((c) => !kind || c.kind === kind)

  return (
    <div className="page">
      <header className="mk-head">
        <h1 className="title" style={{ margin: 0 }}>รายการ</h1>
        <button className="mk-month" onClick={() => setPicker(true)}>{monthLabel(month)}<Ico n="day" size={18} /></button>
      </header>

      <div className="tx-filters">
      <div className="mk-search"><Ico n="search" size={22} /><input value={text} onChange={(e) => onText(e.target.value)} placeholder="ค้นหารายการหรือหมวด" aria-label="ค้นหา" />
        {text && <button className="clear" onClick={() => { setText(''); setDebounced('') }} aria-label="ล้างคำค้น"><Ico n="x" size={18} /></button>}</div>

      <Seg label="ประเภท" value={kind} onChange={(k) => { setKind(k); setCat('') }} options={[['', 'ทั้งหมด'], ['income', 'รายรับ'], ['expense', 'รายจ่าย']]} />

      <div className="chips" role="group" aria-label="หมวดหมู่">
        {visibleCats.map((c) => (
          <button key={c.id} className={'mk-chip' + (cat === c.id ? ' on' : '')} aria-pressed={cat === c.id} style={{ ['--t' as string]: categoryArt(c.icon).tint }} onClick={() => setCat(cat === c.id ? '' : c.id)}>
            <CatIcon k={c.icon} size={32} title="" />{c.name}</button>
        ))}
      </div>

      </div>

      <div className="tx-split">
      <div className="tx-groups">
      {!q.data && <div className="stack"><Skeleton h={64} /><Skeleton h={64} /><Skeleton h={64} /></div>}
      {q.data && groups.length === 0 && (
        <div className="empty-day">{filtered ? <Mukky pose="face-wow" move pet size={150} /> : <Illustration />}<b>ไม่พบรายการ</b><p>{filtered ? 'ลองเปลี่ยนตัวกรองดูนะ' : 'เดือนนี้ยังว่างอยู่เลย'}</p>
          {filtered ? <button className="mk-btn dark" onClick={clear}>ล้างตัวกรอง</button>
            : <button className="mk-btn dark" onClick={() => openAdd()}><Ico n="plus" size={18} />เพิ่มรายการ</button>}</div>
      )}
        {groups.map(([date, items]) => (
          <section key={date}>
            <div className="mk-day"><h2>{dayShort(date)}</h2><span>ใช้ <b>{baht(items.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0))}</b></span></div>
            <AnimatePresence initial={false}>{items.map((t, i) => <TxRow key={t.id} tx={t} index={i} onOpen={editTx} onDelete={(x) => del.mutate(x)} />)}</AnimatePresence>
          </section>
        ))}
      </div>
      {!!q.data?.length && (
        <aside className="tx-sum" aria-label="สรุปตามตัวกรอง">
          <h2>สรุปตามตัวกรอง</h2>
          <div className="line big in"><span>รายรับ</span><b>{totals.in > 0 && '+'}{baht(totals.in)}</b></div>
          <div className="line big"><span>รายจ่าย</span><b>{totals.out > 0 && '-'}{baht(totals.out)}</b></div>
          {topCats.map((c) => <div key={c.key} className="line"><span><CatIcon k={c.icon} size={40} title="" />{c.name}</span><b>{baht(c.total)}</b></div>)}
          <p className="muted">{q.data.length} รายการในเดือนนี้</p>
        </aside>
      )}
      </div>
      <MonthPicker open={picker} month={month} onPick={setMonth} onClose={() => setPicker(false)} />
    </div>
  )
}
