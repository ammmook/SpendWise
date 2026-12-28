import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useState } from 'react'
import { baht, signed } from '../lib/format'
import type { Transfer } from '../lib/ledger'
import type { Tx } from '../lib/types'
import { CatIcon, Ico } from './Ui'

const REVEAL = 96

/** Row you can tap to edit. Swipe left to reveal delete; with a mouse or keyboard the bin button does the same. */
export function TxRow({ tx, onOpen, onDelete, index = 0 }: { tx: Tx; onOpen: (t: Tx) => void; onDelete: (t: Tx) => void; index?: number }) {
  const x = useMotionValue(0)
  const [ask, setAsk] = useState(false)
  const [swiped, setSwiped] = useState(false)
  const settle = (to: number) => { setSwiped(to !== 0); animate(x, to, { type: 'spring', stiffness: 400, damping: 34 }) }
  const name = tx.title || tx.category.name
  const bg = useTransform(x, [-REVEAL, 0], [1, 0])
  const vis = useTransform(x, (v) => (v < -1 ? 'visible' : 'hidden'))
  return (
    <motion.div className="tx-wrap" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, transition: { duration: 0.2 } }} transition={{ delay: Math.min(index, 8) * 0.035, type: 'spring', stiffness: 300, damping: 28 }}>
      {ask ? (
        <div className="tx-ask" role="alertdialog" aria-label="ยืนยันลบรายการ">
          <p><b>ลบรายการนี้ใช่ไหม?</b><small>“{name}” {tx.kind === 'income' ? 'รายรับ' : 'รายจ่าย'} {baht(tx.amount)} · ยอดคงเหลือจะคำนวณใหม่</small></p>
          <div className="ask-btns">
            <button type="button" className="mk-btn soft sm" autoFocus onClick={() => { setAsk(false); settle(0) }}>ยกเลิก</button>
            <button type="button" className="mk-btn danger sm" onClick={() => { setAsk(false); onDelete(tx) }}>ลบ</button>
          </div>
        </div>
      ) : (<>
      <motion.button className="tx-del" style={{ opacity: bg, visibility: vis }} onClick={() => setAsk(true)} aria-label={`ลบ ${name}`}>
        <Ico n="trash" size={22} />ลบ
      </motion.button>
      <motion.div className="mk-tx tx-fg" style={{ x }} drag="x" dragDirectionLock dragConstraints={{ left: -REVEAL, right: 0 }} dragElastic={{ left: 0.1, right: 0 }}
        onDragEnd={(_, i) => settle(i.offset.x < -REVEAL / 2 || i.velocity.x < -400 ? -REVEAL : 0)}
        whileTap={{ scale: 0.985 }} role="button" tabIndex={0} onClick={() => x.get() === 0 && onOpen(tx)}
        onKeyDown={(e) => e.key === 'Enter' && onOpen(tx)} aria-label={`${name} ${signed(tx.amount, tx.kind)}`}>
        <CatIcon k={tx.category.icon} size={52} tile title={tx.category.name} />
        <div><div className="mk-tx-n">{name}</div><div className="mk-tx-c">{tx.category.name}{tx.account && <> · {tx.account.name}</>}</div></div>
        <div className={'mk-tx-a ' + (tx.kind === 'income' ? 'in' : 'out')}>{signed(tx.amount, tx.kind)}</div>
      </motion.div>
      {!swiped && <button type="button" className="tx-bin" onClick={() => setAsk(true)} aria-label={`ลบ ${name}`}><Ico n="trash" size={20} /></button>}
      </>)}
    </motion.div>
  )
}

/** A transfer between two accounts, shown among the day's rows. It is not income or expense, so it never counts in the totals. */
export function TransferRow({ t, from, to }: { t: Transfer; from: string; to: string }) {
  return (
    <div className="mk-tx tx-transfer" role="listitem" aria-label={`โอน ${from} ไป ${to} ${baht(t.amount)}`}>
      <span className="tr-ico"><Ico n="swap" size={24} /></span>
      <div><div className="mk-tx-n">โอน {from} → {to}</div><div className="mk-tx-c">{t.note || 'ไม่นับเป็นรายรับ-รายจ่าย'}</div></div>
      <div className="mk-tx-a">{baht(t.amount)}</div>
    </div>
  )
}
