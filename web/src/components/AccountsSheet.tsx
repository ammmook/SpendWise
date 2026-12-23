import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { MAX_ACCOUNTS, TONES, useAccounts, type Account, type Tone } from '../lib/accounts'
import { baht, dayShort } from '../lib/format'
import { useAccountBalances, useLedger } from '../lib/ledger'
import { Mukky } from './Mukky'
import { PassbookIcon } from './PassbookArt'
import { Sheet } from './Sheet'
import { TransferForm } from './TransferForm'
import { Ico } from './Ui'

type RowSave = { name?: string; tone?: Tone; opening?: number }

/** One account. Name / colour / opening balance are edited as a draft: the trash button turns into a green tick until it is saved. */
function AccRow({ a, opening, balance, onSave, onDelete }: { a: Account; opening: number; balance?: number; onSave: (p: RowSave) => void; onDelete: () => void }) {
  const [name, setName] = useState(a.name)
  const [tone, setTone] = useState<Tone>(a.tone)
  const [open, setOpen] = useState(opening ? String(opening) : '')
  const trimmed = name.trim()
  const openNum = open === '' ? 0 : Number(open)
  const dirty = (trimmed !== a.name && trimmed !== '') || tone !== a.tone || openNum !== opening
  const save = () => {
    if (!dirty) return
    onSave({
      ...(trimmed && trimmed !== a.name ? { name: trimmed } : {}),
      ...(tone !== a.tone ? { tone } : {}),
      ...(openNum !== opening ? { opening: openNum } : {}),
    })
  }
  return (
    <>
      <button type="button" className="acc-dot" aria-label={`เปลี่ยนสีบัญชี ${a.name}`}
        onClick={() => setTone(TONES[(TONES.indexOf(tone) + 1) % TONES.length])}><PassbookIcon tone={tone} size={60} /></button>
      <div className="acc-main">
        <div className="acc-name">
          <input value={name} maxLength={24} aria-label="ชื่อบัญชี" onChange={(e) => setName(e.target.value)}
            onBlur={() => !trimmed && setName(a.name)} onKeyDown={(e) => e.key === 'Enter' && save()} />
          <Ico n="pen" size={15} className="acc-pen" />
        </div>
        <div className="acc-sub">
          <span className={'acc-bal' + (balance !== undefined && balance < 0 ? ' neg' : '')}>คงเหลือ <b>{balance === undefined ? '…' : (balance < 0 ? '-' : '') + baht(balance)}</b></span>
          <label className="acc-open">ตั้งต้น ฿
            <input inputMode="decimal" placeholder="0" value={open} aria-label={`ยอดตั้งต้น ${a.name}`}
              onChange={(e) => /^\d{0,9}(\.\d{0,2})?$/.test(e.target.value) && setOpen(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} />
          </label>
        </div>
      </div>
      {dirty
        ? <button type="button" className="mk-iconbtn acc-save" aria-label={`บันทึกบัญชี ${a.name}`} onClick={save}><Ico n="check" size={20} /></button>
        : <button type="button" className="mk-iconbtn" aria-label={`ลบบัญชี ${a.name}`} onClick={onDelete}><Ico n="trash" size={18} /></button>}
    </>
  )
}

/** Manage accounts: how many, rename, colour, delete. */
export function AccountsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { accounts, add, update, remove } = useAccounts()
  const [ask, setAsk] = useState<string | null>(null)
  const [transfer, setTransfer] = useState(false)
  const ledger = useLedger()
  const { balances, total, transfers, loading } = useAccountBalances(open)
  const full = accounts.length >= MAX_ACCOUNTS
  const target = accounts.find((a) => a.id === ask)
  const nameOf = (id: string) => accounts.find((a) => a.id === id)?.name ?? ''
  if (open && transfer) return (
    <Sheet open={open} onClose={onClose} title="โอนเงินระหว่างบัญชี" kind="wide">
      <TransferForm accounts={accounts} balances={balances} onCancel={() => setTransfer(false)}
        onSave={(t) => { ledger.addTransfer(t); setTransfer(false) }} />
    </Sheet>
  )
  if (open && target) return (
    <Sheet open={open} onClose={onClose} title="ลบบัญชี">
      <div className="sheet-body confirm keep-x" role="alertdialog" aria-label={`ยืนยันลบบัญชี ${target.name}`}>
        <Mukky pose="face-worry" move size={132} />
        <h2 className="title" style={{ margin: 0 }}>ลบบัญชี “{target.name}” ใช่ไหม?</h2>
        <p className="muted" style={{ margin: 0, lineHeight: 1.55 }}>ประวัติรายรับ-รายจ่ายยังอยู่ครบ แต่ลบแล้วต้องสร้างบัญชีใหม่เอง</p>
        <div className="ask-btns">
          <button type="button" className="mk-btn soft" autoFocus onClick={() => setAsk(null)}>ยกเลิก</button>
          <button type="button" className="mk-btn danger" onClick={() => { remove(target.id); setAsk(null) }}>ลบ</button>
        </div>
      </div>
    </Sheet>
  )
  return (
    <Sheet open={open} onClose={onClose} title="บัญชีของฉัน" kind={accounts.length ? 'wide' : ''}>
      <div className="sheet-body">
        <div>
          <h2 className="title" style={{ margin: 0 }}>บัญชีของฉัน</h2>
          <p className="muted" style={{ margin: '2px 0 0' }}>{accounts.length ? <>ตอนนี้มี <b>{accounts.length}</b> บัญชี · เลือกบัญชีได้ตอนจดรายรับ-รายจ่าย</> : 'เลือกบัญชีได้ตอนจดรายรับ-รายจ่าย'}</p>
        </div>
        {accounts.length === 0 && (
          <motion.div className="acc-empty" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Mukky pose="hold" move pet size={290} alt="ยังไม่มีบัญชี" />
            <b>ยังไม่มีบัญชี</b>
            <p>เพิ่มบัญชีเงินสด ธนาคาร หรือ e-wallet จะได้รู้ว่าเงินเข้า-ออกจากที่ไหน</p>
            <button type="button" className="mk-btn" onClick={() => add()}><Ico n="plus" size={22} />เพิ่มบัญชีแรก</button>
          </motion.div>
        )}
        {accounts.length > 0 && <div className="duo">
        <div>
        <ul className="acc-list">
          <AnimatePresence initial={false}>
            {accounts.map((a) => (
              <motion.li key={a.id} className="acc-item" layout="position" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}>
                <AccRow key={a.name + a.tone + a.openingBalance} a={a} opening={a.openingBalance} balance={loading ? undefined : balances[a.id]}
                  onSave={({ opening, ...p }) => update(a.id, { ...p, ...(opening !== undefined ? { openingBalance: opening } : {}) })} onDelete={() => setAsk(a.id)} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <p className="mk-help acc-help">แตะสมุดเพื่อเปลี่ยนสี · แก้ชื่อหรือยอดตั้งต้นแล้วกดติ๊กถูกเพื่อบันทึก</p>
        </div>
        <div className="acc-right">
          <div className="acc-total"><span>รวมทุกบัญชี</span><b>{loading ? '…' : (total < 0 ? '-' : '') + baht(total)}</b></div>
        <button type="button" className="mk-btn wide" disabled={full} onClick={() => add()}><Ico n="plus" size={22} />{full ? `ครบ ${MAX_ACCOUNTS} บัญชีแล้ว` : 'เพิ่มบัญชี'}</button>
        {accounts.length >= 2 && <button type="button" className="mk-btn soft wide" onClick={() => setTransfer(true)}><Ico n="swap" size={22} />โอนเงินระหว่างบัญชี</button>}
        {transfers.length > 0 && (
          <div className="acc-tr">
            <h3>โอนล่าสุด</h3>
            <ul>
              {transfers.slice(0, 5).map((t) => (
                <li key={t.id}>
                  <span className="t"><b>{nameOf(t.from)} → {nameOf(t.to)}</b><small>{dayShort(t.date)}{t.note ? ` · ${t.note}` : ''}</small></span>
                  <span className="v">{baht(t.amount)}</span>
                  <button type="button" className="mk-iconbtn" aria-label={`ลบการโอน ${nameOf(t.from)} ไป ${nameOf(t.to)}`} onClick={() => ledger.removeTransfer(t.id)}><Ico n="trash" size={18} /></button>
                </li>
              ))}
            </ul>
          </div>
        )}
        </div>
        </div>}
      </div>
    </Sheet>
  )
}
