import { baht } from '../lib/format'
import type { Transfer } from '../lib/ledger'
import { Ico } from './Ui'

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
