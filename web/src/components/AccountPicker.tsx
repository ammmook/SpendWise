import { motion } from 'motion/react'
import type { Account } from '../lib/accounts'
import type { Kind } from '../lib/types'
import { PassbookArt, PassbookIcon } from './PassbookArt'
import { Field, Ico } from './Ui'

interface Props { accounts: Account[]; value: string; onChange: (id: string) => void; kind: Kind; onManage?: () => void }

/** Pick which account a transaction goes in/out of. Presentational: parent owns the state. */
export function AccountPicker({ accounts, value, onChange, kind, onManage }: Props) {
  return (
    <Field label={kind === 'expense' ? 'จ่ายจากบัญชี' : 'เข้าบัญชี'}>
      {accounts.length === 0 ? (
        <button type="button" className="acc-none" onClick={onManage}><PassbookArt empty size={56} /><span><b>ยังไม่มีบัญชี</b><small>แตะเพื่อเพิ่ม (ข้ามไปก่อนก็ได้)</small></span><Ico n="right" size={18} /></button>
      ) : (
      <div className="acc-row" role="radiogroup" aria-label="บัญชี">
        {accounts.map((a) => (
          <motion.button type="button" key={a.id} role="radio" aria-checked={value === a.id} className={'acc-chip' + (value === a.id ? ' on' : '')}
            onClick={() => { onChange(a.id); navigator.vibrate?.(6) }} whileTap={{ scale: 0.94 }}>
            <PassbookIcon tone={a.tone} size={24} />{a.name}
          </motion.button>
        ))}
        {onManage && <button type="button" className="acc-chip add" onClick={onManage} aria-label="จัดการบัญชี"><Ico n="pen" size={16} />จัดการ</button>}
      </div>
      )}
    </Field>
  )
}
