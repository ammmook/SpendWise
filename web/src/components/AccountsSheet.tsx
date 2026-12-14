import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { MAX_ACCOUNTS, TONES, useAccounts, type Account, type Tone } from '../lib/accounts'
import { PassbookArt, PassbookIcon } from './PassbookArt'
import { Sheet } from './Sheet'
import { Ico } from './Ui'

/** One account. Name/colour are edited as a draft: the trash button turns into a green tick until the change is saved. */
function AccRow({ a, onSave, onDelete }: { a: Account; onSave: (p: { name?: string; tone?: Tone }) => void; onDelete: () => void }) {
  const [name, setName] = useState(a.name)
  const [tone, setTone] = useState<Tone>(a.tone)
  const trimmed = name.trim()
  const dirty = (trimmed !== a.name && trimmed !== '') || tone !== a.tone
  const save = () => {
    if (!dirty) return
    onSave({ ...(trimmed && trimmed !== a.name ? { name: trimmed } : {}), ...(tone !== a.tone ? { tone } : {}) })
  }
  return (
    <>
      <button type="button" className="acc-dot" aria-label={`เปลี่ยนสีบัญชี ${a.name}`}
        onClick={() => setTone(TONES[(TONES.indexOf(tone) + 1) % TONES.length])}><PassbookIcon tone={tone} size={34} /></button>
      <input value={name} maxLength={24} aria-label="ชื่อบัญชี" onChange={(e) => setName(e.target.value)}
        onBlur={() => !trimmed && setName(a.name)} onKeyDown={(e) => e.key === 'Enter' && save()} />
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
  const full = accounts.length >= MAX_ACCOUNTS
  const target = accounts.find((a) => a.id === ask)
  if (open && target) return (
    <Sheet open={open} onClose={onClose} title="ลบบัญชี">
      <div className="sheet-body confirm" role="alertdialog" aria-label={`ยืนยันลบบัญชี ${target.name}`}>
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
    <Sheet open={open} onClose={onClose} title="บัญชีของฉัน">
      <div className="sheet-body">
        <div>
          <h2 className="title" style={{ margin: 0 }}>บัญชีของฉัน</h2>
          <p className="muted" style={{ margin: '2px 0 0' }}>{accounts.length ? <>ตอนนี้มี <b>{accounts.length}</b> บัญชี · เลือกบัญชีได้ตอนจดรายรับ-รายจ่าย</> : 'เลือกบัญชีได้ตอนจดรายรับ-รายจ่าย'}</p>
        </div>
        {accounts.length === 0 && (
          <motion.div className="acc-empty" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <PassbookArt empty size={180} />
            <b>ยังไม่มีบัญชี</b>
            <p>เพิ่มบัญชีเงินสด ธนาคาร หรือ e-wallet จะได้รู้ว่าเงินเข้า-ออกจากที่ไหน</p>
          </motion.div>
        )}
        <ul className="acc-list">
          <AnimatePresence initial={false}>
            {accounts.map((a) => (
              <motion.li key={a.id} className="acc-item" layout="position" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}>
                <AccRow key={a.name + a.tone} a={a} onSave={(p) => update(a.id, p)} onDelete={() => setAsk(a.id)} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <button type="button" className="mk-btn wide" disabled={full} onClick={() => add()}><Ico n="plus" size={20} />{full ? `ครบ ${MAX_ACCOUNTS} บัญชีแล้ว` : accounts.length ? 'เพิ่มบัญชี' : 'เพิ่มบัญชีแรก'}</button>
        {accounts.length > 0 && <p className="mk-help" style={{ textAlign: 'center', margin: 0 }}>แตะสมุดเพื่อเปลี่ยนสี · แก้ชื่อแล้วกดติ๊กถูกเพื่อบันทึก</p>}
      </div>
    </Sheet>
  )
}
