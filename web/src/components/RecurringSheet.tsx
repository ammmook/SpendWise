import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useMemo, useRef, useState } from 'react'
import calendar from '../assets/mukky/recurring-calendar.webp'
import { useAccounts } from '../lib/accounts'
import { useAuth } from '../lib/auth'
import { brandIcon } from '../lib/brandIcon'
import { baht, dayNum, dayShort, monthOf, todayISO } from '../lib/format'
import { MAX_RULES, nextDue, useRecurring, type RecurringRule, type RuleDraft } from '../lib/recurring'
import { dueIn } from '../lib/recurringDates'
import type { Kind } from '../lib/types'
import { AccountPicker } from './AccountPicker'
import { BillCalendar, BillIcon } from './BillCalendar'
import { Mukky } from './Mukky'
import { Sheet } from './Sheet'
import { CatIcon, Field, Ico, Seg } from './Ui'

const BLANK: RuleDraft = { kind: 'expense', amount: 0, title: '', categoryId: '', accountId: '', day: Math.min(Number(todayISO().slice(8)), 28), active: true }

function RuleForm({ initial, onSave, onDelete, onBack }: { initial: RecurringRule | null; onSave: (d: RuleDraft) => void; onDelete?: () => void; onBack: () => void }) {
  const { api } = useAuth()
  const { accounts } = useAccounts()
  const cats = useQuery({ queryKey: ['cats'], queryFn: api.categories, staleTime: Infinity })
  const [kind, setKind] = useState<Kind>(initial?.kind ?? 'expense')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [catId, setCatId] = useState(initial?.categoryId ?? '')
  const [title, setTitle] = useState(initial?.title ?? '')
  const [accountId, setAccountId] = useState(initial?.accountId ?? '')
  const [day, setDay] = useState(initial?.day ?? BLANK.day)
  const [active, setActive] = useState(initial?.active ?? true)
  const [tried, setTried] = useState(false)
  const [ask, setAsk] = useState(false)
  const shown = useMemo(() => (cats.data ?? []).filter((c) => c.kind === kind), [cats.data, kind])
  const n = Number(amount)
  const missing = !(n > 0) ? 'ใส่จำนวนเงินก่อนนะ' : !catId ? 'เลือกหมวดหมู่ก่อนนะ' : ''
  const next = nextDue(day, todayISO())

  if (ask) return (
    <div className="sheet-body confirm keep-x" role="alertdialog" aria-label="ยืนยันลบรายการประจำ">
      <Mukky pose="face-worry" move size={132} />
      <h2 className="title" style={{ margin: 0 }}>ลบรายการประจำนี้ใช่ไหม?</h2>
      <p className="muted" style={{ margin: 0, lineHeight: 1.55 }}>“{initial?.title || '(ไม่มีชื่อ)'}” จะไม่ถูกเพิ่มเข้ามาอีก ส่วนรายการที่เคยบันทึกไปแล้วยังอยู่ครบ</p>
      <div className="ask-btns">
        <button type="button" className="mk-btn soft" autoFocus onClick={() => setAsk(false)}>ยกเลิก</button>
        <button type="button" className="mk-btn danger" onClick={onDelete}>ลบ</button>
      </div>
    </div>
  )
  return (
    <form className="sheet-body add" onSubmit={(e) => { e.preventDefault(); setTried(true); if (!missing) onSave({ kind, amount: Math.round(n * 100) / 100, title: title.trim(), categoryId: catId, accountId, day, active }) }}>
      <div className="voice-head">
        <button type="button" className="mk-iconbtn" onClick={onBack} aria-label="กลับ"><Ico n="left" size={22} /></button>
        <h2 className="title" style={{ margin: 0 }}>{initial ? 'แก้รายการประจำ' : 'เพิ่มรายการประจำ'}</h2>
      </div>
      <div className="duo">
        <div className="form-col">
          <Seg label="ประเภท" value={kind} onChange={(k) => { setKind(k); setCatId('') }} options={[['expense', 'รายจ่าย'], ['income', 'รายรับ']]} />
          <label className={'mk-amount big ' + kind + (amount.length > 9 ? ' xlong' : amount.length > 7 ? ' long' : '')} onClick={(e) => e.currentTarget.querySelector('input')?.focus()}>
            <span>{kind === 'income' ? '+' : '-'}฿</span>
            <input inputMode="decimal" placeholder="0" value={amount} aria-label="จำนวนเงิน"
              onChange={(e) => /^\d{0,9}(\.\d{0,2})?$/.test(e.target.value) && setAmount(e.target.value)} />
          </label>
          <Field label="ทุกวันที่" help={day > 28 ? 'เดือนไหนไม่มีวันที่นี้ จะใช้วันสุดท้ายของเดือนแทน' : undefined}>
            <div className="rc-days" role="radiogroup" aria-label="วันที่ของเดือน">
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <button type="button" key={d} role="radio" aria-checked={day === d} className={'rc-day' + (day === d ? ' on' : '')} onClick={() => setDay(d)}>{d}</button>
              ))}
            </div>
          </Field>
          <p className="mk-note" aria-live="polite">{active ? <>ครั้งถัดไป <b>{next === todayISO() ? 'วันนี้' : dayShort(next)}</b></> : 'พักไว้อยู่ ยังไม่เพิ่มรายการให้'}</p>
        </div>
        <div className="form-col">
          <AccountPicker accounts={accounts} value={accountId} onChange={(id) => setAccountId((cur) => (cur === id ? '' : id))} kind={kind} />
          <Field label="หมวดหมู่" error={tried && !catId && n > 0 ? 'เลือกหมวดหมู่ก่อนนะ' : undefined}>
            <div className="mk-cats">
              {shown.map((c) => (
                <button type="button" key={c.id} className={'mk-cat' + (catId === c.id ? ' on' : '')} aria-pressed={catId === c.id} onClick={() => setCatId(c.id)}>
                  <span><CatIcon k={c.icon} size={64} title="" /></span>{c.name}
                </button>
              ))}
            </div>
          </Field>
          <Field label="ชื่อรายการ" id="rc-title" help={kind === 'expense' ? 'พิมพ์ชื่อบริการ เช่น Netflix แล้วไอคอนของบริการจะขึ้นในปฏิทิน' : undefined}>
            <div className="mk-input">{brandIcon(title) && <BillIcon title={title} icon="other" size={34} />}<input id="rc-title" value={title} maxLength={80} placeholder={kind === 'expense' ? 'เช่น ค่าเช่าห้อง' : 'เช่น เงินเดือน'} onChange={(e) => setTitle(e.target.value)} /></div>
          </Field>
        </div>
      </div>
      <div className="add-acts">
        <button className="mk-btn wide" type="submit">บันทึกเลย</button>
        <p className="mk-help" aria-live="polite">{tried && missing && <span className="err-text">{missing}</span>}</p>
        {initial && (
          <div className="mk-grid2">
            <button className="mk-btn soft" type="button" onClick={() => setActive((a) => !a)}>{active ? 'พักรายการนี้ไว้ก่อน' : 'เปิดใช้อีกครั้ง'}</button>
            {onDelete && <button className="mk-btn stop" type="button" onClick={() => setAsk(true)}>ลบรายการประจำนี้</button>}
          </div>
        )}
      </div>
    </form>
  )
}

/** List and edit recurring entries. */
export function RecurringSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { api } = useAuth()
  const cats = useQuery({ queryKey: ['cats'], queryFn: api.categories, staleTime: Infinity })
  const { accounts } = useAccounts()
  const { rules, add, update, remove } = useRecurring()
  const [mode, setMode] = useState<'list' | 'new' | string>('list') // string = rule id being edited
  const editing = rules.find((r) => r.id === mode) ?? null
  const close = () => { setMode('list'); setDay(null); onClose() }
  const catOf = (id: string) => cats.data?.find((c) => c.id === id)
  const today = todayISO()
  const [month, setMonth] = useState(monthOf(today))
  const [day, setDay] = useState<number | null>(null) // day picked on the calendar
  const list = useRef<HTMLDivElement>(null)
  const bills = rules.filter((r) => r.active && r.kind === 'expense')
  const onDay = day === null ? [] : bills.filter((r) => dayNum(dueIn(r.day, month)) === day)
  const shown = onDay.length ? onDay : rules // a day emptied by an edit falls back to the whole list
  const pickDay = (d: number | null) => {
    setDay(d)
    if (d !== null) requestAnimationFrame(() => list.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }

  if (open && (mode === 'new' || editing)) return (
    <Sheet open={open} onClose={close} title={editing ? 'แก้รายการประจำ' : 'เพิ่มรายการประจำ'} kind="wide">
      <RuleForm key={editing?.id ?? 'new'} initial={editing} onBack={() => setMode('list')}
        onSave={(d) => { if (editing) update(editing.id, d); else add(d); setMode('list') }}
        onDelete={editing ? () => { remove(editing.id); setMode('list') } : undefined} />
    </Sheet>
  )
  return (
    <Sheet open={open} onClose={close} title="รายการประจำ" kind={rules.length ? 'mid' : ''}>
      <div className="sheet-body">
        <div>
          <h2 className="title" style={{ margin: 0 }}>รายการประจำ</h2>
          {!bills.length && <p className="muted" style={{ margin: '2px 0 0' }}>ค่าเช่า สมาชิกรายเดือน ผ่อนบัตร ตั้งครั้งเดียว ไม่ต้องจดซ้ำทุกเดือน</p>}
        </div>
        {rules.length === 0 && (
          <motion.div className="acc-empty" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <img src={calendar} width={230} height={230} alt="ยังไม่มีรายการประจำ" />
            <b>ยังไม่มีรายการประจำ</b>
            <p>เพิ่มรายการที่เกิดขึ้นซ้ำทุกเดือน เช่น ค่าเช่าห้อง หรือเงินเดือน</p>
            <button type="button" className="mk-btn" onClick={() => setMode('new')}><Ico n="plus" size={22} />เพิ่มรายการแรก</button>
          </motion.div>
        )}
        {bills.length > 0 && <BillCalendar rules={bills} month={month} onMonth={(m) => { setMonth(m); setDay(null) }} day={onDay.length ? day : null} onDay={pickDay} catIcon={(id) => catOf(id)?.icon ?? 'other'} />}
        {rules.length > 0 && <div ref={list}>
          {bills.length > 0 && <div className="day-h rc-h">
            <h3>{onDay.length ? dayShort(dueIn(day!, month)) : 'ทั้งหมด'}</h3>
            {onDay.length > 0 && <button type="button" onClick={() => setDay(null)}>ดูทั้งหมด</button>}
          </div>}
          <ul className="rc-list">
          {shown.map((r, i) => {
            const c = catOf(r.categoryId)
            const acc = accounts.find((a) => a.id === r.accountId)
            return (
              <motion.li key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <button type="button" className={'rc-item' + (r.active ? '' : ' paused')} onClick={() => setMode(r.id)} aria-label={`แก้ ${r.title || c?.name || 'รายการประจำ'}`}>
                  <BillIcon title={r.title} icon={c?.icon ?? 'other'} size={52} />
                  <span className="t">
                    <b>{r.title || c?.name || 'รายการประจำ'}</b>
                    <small>ทุกวันที่ {r.day}{acc ? ` · ${acc.name}` : ''} · {r.active ? `ครั้งถัดไป ${dayShort(nextDue(r.day, today))}` : 'พักอยู่'}</small>
                  </span>
                  <span className={'v ' + r.kind}>{r.kind === 'income' ? '+' : '-'}{baht(r.amount)}</span>
                </button>
              </motion.li>
            )
          })}
        </ul></div>}
        {rules.length > 0 && <button type="button" className="mk-btn wide" disabled={rules.length >= MAX_RULES} onClick={() => setMode('new')}><Ico n="plus" size={22} />เพิ่มรายการประจำ</button>}
      </div>
    </Sheet>
  )
}
