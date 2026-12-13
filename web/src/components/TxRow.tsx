import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { signed } from '../lib/format'
import type { Tx } from '../lib/types'
import { CatIcon, Ico } from './Ui'

const REVEAL = 88

/** Row you can tap to edit, or swipe left to reveal delete. */
export function TxRow({ tx, onOpen, onDelete, index = 0 }: { tx: Tx; onOpen: (t: Tx) => void; onDelete: (t: Tx) => void; index?: number }) {
  const x = useMotionValue(0)
  const bg = useTransform(x, [-REVEAL, 0], [1, 0])
  const vis = useTransform(x, (v) => (v < -1 ? 'visible' : 'hidden'))
  return (
    <motion.div className="tx-wrap" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, transition: { duration: 0.2 } }} transition={{ delay: Math.min(index, 8) * 0.035, type: 'spring', stiffness: 300, damping: 28 }}>
      <motion.button className="tx-del" style={{ opacity: bg, visibility: vis }} onClick={() => onDelete(tx)} aria-label={`ลบ ${tx.title || tx.category.name}`}>
        <Ico n="trash" size={20} />ลบ
      </motion.button>
      <motion.div className="mk-tx tx-fg" style={{ x }} drag="x" dragDirectionLock dragConstraints={{ left: -REVEAL, right: 0 }} dragElastic={{ left: 0.1, right: 0 }}
        onDragEnd={(_, i) => animate(x, i.offset.x < -REVEAL / 2 || i.velocity.x < -400 ? -REVEAL : 0, { type: 'spring', stiffness: 400, damping: 34 })}
        whileTap={{ scale: 0.985 }} role="button" tabIndex={0} onClick={() => x.get() === 0 && onOpen(tx)}
        onKeyDown={(e) => e.key === 'Enter' && onOpen(tx)} aria-label={`${tx.title || tx.category.name} ${signed(tx.amount, tx.kind)}`}>
        <CatIcon k={tx.category.key} title={tx.category.name} />
        <div><div className="mk-tx-n">{tx.title || tx.category.name}</div><div className="mk-tx-c">{tx.category.name}</div></div>
        <div className={'mk-tx-a ' + (tx.kind === 'income' ? 'in' : 'out')}>{signed(tx.amount, tx.kind)}</div>
      </motion.div>
    </motion.div>
  )
}
