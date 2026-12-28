import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../lib/auth'
import { addDays, amountWidth, dayShort, todayISO } from '../lib/format'
import type { Kind, Tx } from '../lib/types'
import { useAccounts } from '../lib/accounts'
import type { VoiceDraft } from '../lib/voice'
import { AccountPicker } from './AccountPicker'
import { AccountsSheet } from './AccountsSheet'
import { CategoriesSheet } from './CategoriesSheet'
import { Mukky } from './Mukky'
import { Sheet } from './Sheet'
import { useToast } from './Toast'
import { CatIcon, Field, Ico, Seg } from './Ui'
import { VoiceEntry } from './VoiceEntry'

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
  const { accounts } = useAccounts()
  const [accountId, setAccountId] = useState('') // '' = no account (optional)
  const [voice, setVoice] = useState(false)
  const [manage, setManage] = useState(false)
  const [manageCats, setManageCats] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const amountRef = useRef<HTMLInputElement>(null)

  useEffect(() => { // reset whenever the sheet opens
    if (!open) return
    setTried(false); setVoice(false); setConfirmDel(false); setManage(false); setManageCats(false); setAccountId(editing?.account?.id ?? '')
    setKind(editing?.kind ?? 'expense'); setAmount(editing ? String(editing.amount) : ''); setCatId(editing?.category.id ?? '')
    setTitle(editing?.title ?? ''); setDate(editing?.date ?? defaultDate ?? todayISO())
    const t = setTimeout(() => amountRef.current?.focus({ preventScroll: true }), 350)
    return () => clearTimeout(t)
  }, [open, editing, defaultDate]) // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => (cats.data ?? []).filter((c) => c.kind === kind), [cats.data, kind])
  const picked = shown.some((c) => c.id === catId) // false again when the chosen one is deleted while managing
  const n = Number(amount)
  const missing = !(n > 0) ? 'ใส่จำนวนเงินก่อนนะ' : !picked ? 'เลือกหมวดหมู่ก่อนนะ' : ''

  const save = useMutation({
    mutationFn: () => {
      const input = { categoryId: catId, kind, amount: Math.round(n * 100) / 100, title: title.trim(), date, accountId }
      return toast.track(editing ? api.updateTx(editing.id, input) : api.createTx(input), {
        loading: editing ? 'กำลังแก้ไข…' : 'กำลังบันทึก…',
        done: (t) => ({
          tone: 'ok', text: `${editing ? 'แก้ไขแล้ว' : 'บันทึกแล้ว'} ฿${t.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} · ${t.category.name}`,
          action: editing ? undefined : { label: 'ยกเลิก', run: () => { toast.track(api.deleteTx(t.id), { loading: 'กำลังยกเลิก…', done: 'ยกเลิกรายการแล้ว' }).then(() => qc.invalidateQueries(), () => {}) } },
        }),
      })
    },
    onSuccess: () => { qc.invalidateQueries(); navigator.vibrate?.(12); onClose() },
  })

  const del = useMutation({
    mutationFn: () => toast.track(api.deleteTx(editing!.id), { loading: 'กำลังลบ…', done: 'ลบรายการแล้ว' }),
    onSuccess: () => { qc.invalidateQueries(); onClose() },
  })

  const applyVoice = (d: VoiceDraft) => {
    const c = cats.data?.find((x) => x.key === d.categoryKey)
    setKind(d.kind); setAmount(String(d.amount)); setCatId(c?.id ?? ''); setTitle(d.title)
    if (d.accountId) setAccountId(d.accountId)
    setVoice(false)
  }
  const submit = () => { setTried(true); if (!missing) save.mutate() }
  const switchKind = (k: Kind) => { setKind(k); setCatId('') }

  const inn = kind === 'income'
  const today = todayISO(), yesterday = addDays(today, -1)
  const dates = [[today, 'วันนี้'], [yesterday, 'เมื่อวาน'], ...(date === today || date === yesterday ? [] : [[date, dayShort(date)]])]

  return (
    <>
    <Sheet kind="full" open={open} onClose={onClose} title={editing ? 'แก้ไขรายการ' : 'เพิ่มรายการ'}>
      <form className="addp" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <header>
          <button type="button" className="mk-iconbtn" onClick={onClose} aria-label="ปิด"><Ico n="x" size={22} /></button>
          <h2 className="title">{editing ? 'แก้ไขรายการ' : 'เพิ่มรายการ'}</h2>
          {!editing && <button type="button" className="mk-btn dark sm" onClick={() => setVoice(true)} aria-label="พูดเพื่อจด"><Ico n="mic" size={20} />พูด</button>}
        </header>

        <div className="addg">
          <section className={'stage ' + (inn ? 'in' : 'out')}>
            <Seg label="ประเภท" value={kind} onChange={switchKind} options={[['expense', 'รายจ่าย'], ['income', 'รายรับ']]} />
            <Mukky pose={!(n > 0) ? 'face-sleep' : inn ? 'face-joy' : n >= 1000 ? 'face-wow' : 'face-smile'} move pet size={260} beat={amount.length + (inn ? 1 : 0)} />
            <label className={'mk-amount' + (amount.length > 9 ? ' xlong' : amount.length > 7 ? ' long' : '')}>
              <span>{inn ? '+' : '-'}฿</span>
              <input ref={amountRef} inputMode="decimal" autoComplete="off" placeholder="0" value={amount} aria-label="จำนวนเงิน" style={{ width: amountWidth(amount) }}
                onChange={(e) => /^\d{0,9}(\.\d{0,2})?$/.test(e.target.value) && setAmount(e.target.value)} />
            </label>
            <div className="dates">
              {dates.map(([d, label]) => <button type="button" key={d} className={'mk-chip' + (d === date ? ' on' : '')} aria-pressed={d === date} onClick={() => setDate(d)}>{label}</button>)}
              <label className="mk-chip date-chip">
                <Ico n="day" size={18} />เลือกวัน
                {/* real input stretched over the chip: a native tap opens the picker on iOS/Android (showPicker() isn't reliable there) */}
                <input type="date" className="date-over" value={date} aria-label="วันที่" onChange={(e) => e.target.value && setDate(e.target.value)} />
              </label>
            </div>
          </section>

          <div className="add-right">
            <AccountPicker accounts={accounts} value={accountId} onChange={(id) => setAccountId((cur) => (cur === id ? '' : id))} kind={kind} onManage={() => setManage(true)} />

            <Field label="หมวดหมู่" error={tried && !picked && n > 0 ? 'เลือกหมวดหมู่ก่อนนะ' : undefined}>
              <div className="mk-cats">
                {shown.map((c, i) => (
                  <motion.button type="button" key={c.id} className={'mk-cat' + (catId === c.id ? ' on' : '')} onClick={() => { setCatId(c.id); navigator.vibrate?.(6) }}
                    aria-pressed={catId === c.id} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.025, type: 'spring', stiffness: 400, damping: 26 }}
                    whileTap={{ scale: 0.92 }}>
                    <motion.span animate={catId === c.id ? { scale: [1, 1.18, 1], rotate: [0, -6, 0] } : {}} transition={{ duration: 0.35 }}><CatIcon k={c.icon} size={92} title="" /></motion.span>
                    {c.name}
                  </motion.button>
                ))}
                <button type="button" className="mk-cat" onClick={() => setManageCats(true)}><span className="cat-gear"><Ico n="pen" size={26} /></span>จัดการหมวด</button>
              </div>
            </Field>

            <Field label="ชื่อรายการ">
              <div className="mk-input"><input value={title} maxLength={80} aria-label="ชื่อรายการ" placeholder={kind === 'expense' ? 'เช่น ข้าวมันไก่' : 'เช่น พี่เมย์เลี้ยงน้ำ'} onChange={(e) => setTitle(e.target.value)} /></div>
            </Field>

            <div className="add-acts">
              <button className="mk-btn wide" type="submit" disabled={!!missing || save.isPending}>{save.isPending ? 'กำลังบันทึก…' : 'บันทึกเลย'}</button>
              <p className="muted" aria-live="polite">{missing}</p>
              {editing && <button className="mk-btn stop wide" type="button" onClick={() => setConfirmDel(true)}>ลบรายการนี้</button>}
            </div>
          </div>
        </div>
      </form>
    </Sheet>

    <Sheet open={open && confirmDel && !!editing} onClose={() => setConfirmDel(false)} title="ยืนยันลบรายการ">
      {editing && (
        <div className="sheet-body confirm" role="alertdialog" aria-label="ยืนยันลบรายการ">
          <Mukky pose="face-worry" move size={132} />
          <h2 className="title" style={{ margin: 0 }}>ลบรายการนี้ใช่ไหม?</h2>
          <p className="muted" style={{ margin: 0 }}>“{editing.title || editing.category.name}” {editing.kind === 'income' ? 'รายรับ' : 'รายจ่าย'} ฿{editing.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} · ยอดคงเหลือจะคำนวณใหม่</p>
          <div className="ask-btns">
            <button type="button" className="mk-btn soft" autoFocus onClick={() => setConfirmDel(false)}>ยกเลิก</button>
            <button type="button" className="mk-btn danger" onClick={() => del.mutate()} disabled={del.isPending}>{del.isPending ? 'กำลังลบ…' : 'ลบ'}</button>
          </div>
        </div>
      )}
    </Sheet>
    <Sheet kind="wide" open={open && voice} onClose={() => setVoice(false)} title="พูดเพื่อจด">
      <VoiceEntry categories={cats.data ?? []} accounts={accounts} onApply={applyVoice} onCancel={() => setVoice(false)} />
    </Sheet>
    <AccountsSheet open={open && manage} onClose={() => setManage(false)} />
    <CategoriesSheet open={open && manageCats} onClose={() => setManageCats(false)} startKind={kind} onCreated={(c) => { setKind(c.kind); setCatId(c.id); setManageCats(false) }} />
    </>
  )
}
