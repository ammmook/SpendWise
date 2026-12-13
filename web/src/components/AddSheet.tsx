import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../lib/auth'
import { dayShort, todayISO } from '../lib/format'
import type { Kind, Tx } from '../lib/types'
import { Sheet } from './Sheet'
import { useToast } from './Toast'
import { CatIcon, Field, Ico, Seg } from './Ui'

interface Props { open: boolean; onClose: () => void; editing?: Tx | null; defaultDate?: string }

export function AddSheet({ open, onClose, editing, defaultDate }: Props) {
  const { api } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const cats = useQuery({ queryKey: ['cats'], queryFn: api.categories, staleTime: Infinity })
  const [kind, setKind] = useState<Kind>('expense')
  const [amount, setAmount] = useState('')
  const [catId, setCatId] = useState('')
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(todayISO())
  const [tried, setTried] = useState(false)
  const amountRef = useRef<HTMLInputElement>(null)
  const dateRef = useRef<HTMLInputElement>(null)

  useEffect(() => { // reset whenever the sheet opens
    if (!open) return
    setTried(false)
    setKind(editing?.kind ?? 'expense'); setAmount(editing ? String(editing.amount) : ''); setCatId(editing?.category.id ?? '')
    setTitle(editing?.title ?? ''); setDate(editing?.date ?? defaultDate ?? todayISO())
    const t = setTimeout(() => amountRef.current?.focus({ preventScroll: true }), 350)
    return () => clearTimeout(t)
  }, [open, editing, defaultDate])

  const shown = useMemo(() => (cats.data ?? []).filter((c) => c.kind === kind), [cats.data, kind])
  const n = Number(amount)
  const missing = !(n > 0) ? 'ใส่จำนวนเงินก่อนนะ' : !catId ? 'เลือกหมวดหมู่ก่อนนะ' : ''

  const save = useMutation({
    mutationFn: () => {
      const input = { categoryId: catId, kind, amount: Math.round(n * 100) / 100, title: title.trim(), date }
      return editing ? api.updateTx(editing.id, input) : api.createTx(input)
    },
    onSuccess: (t) => {
      qc.invalidateQueries()
      navigator.vibrate?.(12)
      onClose()
      toast({
        tone: 'ok', text: `${editing ? 'แก้ไขแล้ว' : 'บันทึกแล้ว'} ฿${t.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} · ${t.category.name}`,
        action: editing ? undefined : { label: 'ยกเลิก', run: () => api.deleteTx(t.id).then(() => qc.invalidateQueries()) },
      })
    },
    onError: (e: Error) => toast({ tone: 'bad', text: e.message }),
  })

  const del = useMutation({
    mutationFn: () => api.deleteTx(editing!.id),
    onSuccess: () => { qc.invalidateQueries(); onClose(); toast({ tone: 'ok', text: 'ลบรายการแล้ว' }) },
    onError: (e: Error) => toast({ tone: 'bad', text: e.message }),
  })

  const submit = () => { setTried(true); if (!missing) save.mutate() }
  const switchKind = (k: Kind) => { setKind(k); setCatId('') }

  return (
    <Sheet open={open} onClose={onClose} title={editing ? 'แก้ไขรายการ' : 'เพิ่มรายการ'}>
      <form className="sheet-body add" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <h2 className="title" style={{ margin: 0 }}>{editing ? 'แก้ไขรายการ' : 'เพิ่มรายการ'}</h2>

        <Seg label="ประเภท" value={kind} onChange={switchKind} options={[['expense', 'รายจ่าย'], ['income', 'รายรับ']]} />

        <label className="mk-amount" onClick={() => amountRef.current?.focus()}>
          <span>฿</span>
          <input ref={amountRef} inputMode="decimal" placeholder="0" value={amount} aria-label="จำนวนเงิน" style={{ color: n > 0 ? 'var(--ink)' : 'var(--lilac)' }}
            onChange={(e) => /^\d{0,9}(\.\d{0,2})?$/.test(e.target.value) && setAmount(e.target.value)} />
        </label>

        <div className="add-meta">
          <label className="mk-chip txt date-chip">
            <Ico n="day" size={18} />{date === todayISO() ? 'วันนี้' : dayShort(date)}
            {/* real input stretched over the chip: a native tap opens the picker on iOS/Android (showPicker() isn't reliable there) */}
            <input ref={dateRef} type="date" className="date-over" value={date} aria-label="วันที่" onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
        </div>

        <Field label="หมวดหมู่" error={tried && !catId && n > 0 ? 'เลือกหมวดหมู่ก่อนนะ' : undefined}>
          <div className="mk-cats">
            {shown.map((c, i) => (
              <motion.button type="button" key={c.id} className={'mk-cat' + (catId === c.id ? ' on' : '')} onClick={() => { setCatId(c.id); navigator.vibrate?.(6) }}
                aria-pressed={catId === c.id} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.025, type: 'spring', stiffness: 400, damping: 26 }}
                whileTap={{ scale: 0.92 }}>
                <motion.span animate={catId === c.id ? { scale: [1, 1.18, 1], rotate: [0, -6, 0] } : {}} transition={{ duration: 0.35 }}><CatIcon k={c.key} size={48} /></motion.span>
                {c.name}
              </motion.button>
            ))}
          </div>
        </Field>

        <Field label="ชื่อรายการ">
          <div className="mk-input"><Ico n="pen" size={20} /><input value={title} maxLength={80} placeholder={kind === 'expense' ? 'เช่น ข้าวมันไก่' : 'เช่น พี่เมย์เลี้ยงน้ำ'} onChange={(e) => setTitle(e.target.value)} /></div>
        </Field>

        <div className="add-foot">
          <p className="mk-help" aria-live="polite">{tried && missing ? <span className="err-text">{missing}</span> : missing ? missing : ' '}</p>
          <button className="mk-btn wide" type="submit" disabled={!!missing || save.isPending}>{save.isPending ? 'กำลังบันทึก…' : 'บันทึกเลย'}</button>
          {editing && <button className="mk-btn ghost wide" type="button" onClick={() => del.mutate()} disabled={del.isPending} style={{ marginTop: 8, color: 'var(--coral)' }}>{del.isPending ? 'กำลังลบ…' : 'ลบรายการนี้'}</button>}
        </div>
      </form>
    </Sheet>
  )
}
