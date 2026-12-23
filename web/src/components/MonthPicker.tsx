import { useState } from 'react'
import { MONTH_NAMES } from '../lib/format'
import { Sheet } from './Sheet'
import { Ico } from './Ui'

export function MonthPicker({ open, month, onPick, onClose }: { open: boolean; month: string; onPick: (m: string) => void; onClose: () => void }) {
  const [year, setYear] = useState(Number(month.slice(0, 4)))
  const [curY, curM] = [Number(month.slice(0, 4)), Number(month.slice(5))]
  return (
    <Sheet open={open} onClose={onClose} title="เลือกเดือน">
      <div className="sheet-body">
        <h2 className="title">เลือกเดือน</h2>
        <div className="mp-year">
          <button className="mk-iconbtn" onClick={() => setYear(year - 1)} aria-label="ปีก่อนหน้า"><Ico n="left" /></button>
          <b>{year + 543}</b>
          <button className="mk-iconbtn" onClick={() => setYear(year + 1)} aria-label="ปีถัดไป"><Ico n="right" /></button>
        </div>
        <div className="mp-grid">
          {MONTH_NAMES.map((n, i) => (
            <button key={n} className={'mk-chip txt' + (year === curY && i + 1 === curM ? ' on' : '')}
              onClick={() => { onPick(`${year}-${String(i + 1).padStart(2, '0')}`); onClose() }}>{n}</button>
          ))}
        </div>
      </div>
    </Sheet>
  )
}
