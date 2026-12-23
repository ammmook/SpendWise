import { useState } from 'react'
import { addMonths, MONTH_NAMES, monthLabel } from '../lib/format'
import { Sheet } from './Sheet'
import { Ico } from './Ui'

/** Month in the page header: one month back, tap the name to pick any, one month on. */
export function MonthStep({ month, onPick }: { month: string; onPick: (m: string) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mk-step">
      <button type="button" className="mk-iconbtn" onClick={() => onPick(addMonths(month, -1))} aria-label="เดือนก่อนหน้า"><Ico n="left" size={20} /></button>
      <button type="button" className="m" onClick={() => setOpen(true)} aria-label={`เลือกเดือน ${monthLabel(month)}`}>{monthLabel(month)}</button>
      <button type="button" className="mk-iconbtn" onClick={() => onPick(addMonths(month, 1))} aria-label="เดือนถัดไป"><Ico n="right" size={20} /></button>
      <MonthPicker open={open} month={month} onPick={onPick} onClose={() => setOpen(false)} />
    </div>
  )
}

export function MonthPicker({ open, month, onPick, onClose }: { open: boolean; month: string; onPick: (m: string) => void; onClose: () => void }) {
  const [year, setYear] = useState(Number(month.slice(0, 4)))
  const [was, setWas] = useState(open)
  if (was !== open) { setWas(open); if (open) setYear(Number(month.slice(0, 4))) } // always opens on the year being shown
  const [curY, curM] = [Number(month.slice(0, 4)), Number(month.slice(5))]
  return (
    <Sheet open={open} onClose={onClose} title="เลือกเดือน">
      <div className="sheet-body">
        <h2 className="title">เลือกเดือน</h2>
        <div className="mp-year">
          <button className="mk-iconbtn" onClick={() => setYear(year - 1)} aria-label="ปีก่อนหน้า"><Ico n="left" /></button>
          <b aria-live="polite">{year + 543}</b>
          <button className="mk-iconbtn" onClick={() => setYear(year + 1)} aria-label="ปีถัดไป"><Ico n="right" /></button>
        </div>
        <div className="mp-grid">
          {MONTH_NAMES.map((n, i) => (
            <button key={n} className={'mk-chip txt' + (year === curY && i + 1 === curM ? ' on' : '')} aria-pressed={year === curY && i + 1 === curM}
              onClick={() => { onPick(`${year}-${String(i + 1).padStart(2, '0')}`); onClose() }}>{n}</button>
          ))}
        </div>
      </div>
    </Sheet>
  )
}
