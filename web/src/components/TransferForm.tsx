import { useState } from 'react'
import type { Account } from '../lib/accounts'
import { baht, dayShort, todayISO } from '../lib/format'
import type { Transfer } from '../lib/ledger'
import { PassbookIcon } from './PassbookArt'
import { Field, Ico } from './Ui'

function Pick({ label, accounts, value, onChange }: { label: string; accounts: Account[]; value: string; onChange: (id: string) => void }) {
  return (
    <Field label={label}>
      <div className="acc-row" role="radiogroup" aria-label={label}>
        {accounts.map((a) => (
          <button type="button" key={a.id} role="radio" aria-checked={value === a.id}
            className={'acc-chip' + (value === a.id ? ' on' : '')} onClick={() => onChange(a.id)}>
            <PassbookIcon tone={a.tone} size={34} />{a.name}
          </button>
        ))}
      </div>
    </Field>
  )
}

/** Move money from one account to another (e.g. withdraw cash from the bank). */
export function TransferForm({ accounts, balances, onSave, onCancel }: {
  accounts: Account[]; balances: Record<string, number>; onSave: (t: Omit<Transfer, 'id'>) => void; onCancel: () => void
}) {
  const [from, setFrom] = useState(accounts[0]?.id ?? '')
  const [to, setTo] = useState(accounts[1]?.id ?? '')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const n = Number(amount)
  const missing = !from || !to ? 'เลือกบัญชีต้นทางและปลายทาง' : from === to ? 'เลือกบัญชีที่ต่างกัน' : !(n > 0) ? 'ใส่จำนวนเงินก่อนนะ' : ''
  const short = n > 0 && from && (balances[from] ?? 0) < n
  const pickFrom = (id: string) => { setFrom(id); if (id === to) setTo(accounts.find((a) => a.id !== id)?.id ?? '') }
  const pickTo = (id: string) => { setTo(id); if (id === from) setFrom(accounts.find((a) => a.id !== id)?.id ?? '') }
  return (
    <form className="sheet-body add" onSubmit={(e) => { e.preventDefault(); setTried(true); if (!missing) onSave({ from, to, amount: Math.round(n * 100) / 100, date, note: note.trim() }) }}>
      <div className="voice-head">
        <button type="button" className="mk-iconbtn" onClick={onCancel} aria-label="กลับ"><Ico n="left" size={20} /></button>
        <h2 className="title" style={{ margin: 0 }}>โอนเงินระหว่างบัญชี</h2>
      </div>
      <div className="duo">
        <div className="form-col">
          <label className={'mk-amount big' + (amount.length > 9 ? ' xlong' : amount.length > 7 ? ' long' : '')} onClick={(e) => e.currentTarget.querySelector('input')?.focus()}>
            <span>฿</span>
            <input inputMode="decimal" placeholder="0" value={amount} aria-label="จำนวนเงินที่โอน"
              onChange={(e) => /^\d{0,9}(\.\d{0,2})?$/.test(e.target.value) && setAmount(e.target.value)} />
          </label>
          {short && <p className="mk-note" role="status">บัญชีต้นทางมีแค่ {baht(Math.max(balances[from] ?? 0, 0))} โอนได้ แต่ยอดจะติดลบ</p>}
          <Field label="วันที่โอน">
            <div className="acc-row">
              <label className="mk-chip on date-chip">
                <Ico n="day" size={18} />{date === todayISO() ? 'วันนี้' : dayShort(date)}
                <input type="date" className="date-over" value={date} aria-label="วันที่โอน" onChange={(e) => e.target.value && setDate(e.target.value)} />
              </label>
            </div>
          </Field>
        </div>
        <div className="form-col">
          <Pick label="จากบัญชี" accounts={accounts} value={from} onChange={pickFrom} />
          <Pick label="ไปบัญชี" accounts={accounts} value={to} onChange={pickTo} />
          <Field label="โน้ต (ไม่บังคับ)">
            <div className="mk-input"><input value={note} maxLength={40} placeholder="เช่น ถอนเงินสดใช้ในสัปดาห์นี้" onChange={(e) => setNote(e.target.value)} /></div>
          </Field>
        </div>
      </div>
      <div className="add-acts">
        <button className="mk-btn wide" type="submit">โอนเลย</button>
        <p className="mk-help" aria-live="polite">{tried && missing && <span className="err-text">{missing}</span>}</p>
      </div>
    </form>
  )
}
