import { motion } from 'motion/react'
import { categoryArt } from '../lib/categoryArt'
import { baht } from '../lib/format'
import type { MonthSummary } from '../lib/types'
import { CatIcon } from './Ui'

const grow = { duration: 0.7, ease: [0.22, 1, 0.36, 1] } as const

/** The month's spending as one coloured strip, then a row per category. The bars in the rows are measured against the biggest category. */
export function CategoryMix({ s }: { s: MonthSummary }) {
  const top = Math.max(...s.byCategory.map((c) => c.total), 1)
  return (
    <>
      <motion.div className="mix" role="img" aria-label={`รายจ่ายรวม ${baht(s.expense)} แยก ${s.byCategory.length} หมวด`}
        initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={grow}>
        {s.byCategory.map((c) => <i key={c.category.id} style={{ flexGrow: c.total, background: categoryArt(c.category.icon).bar }} />)}
      </motion.div>
      <div>
        {s.byCategory.map((c, i) => (
          <div key={c.category.id} className="mk-leg-row">
            <CatIcon k={c.category.icon} size={52} tile title="" />
            <span className="mk-leg-n">{c.category.name}</span>
            <span className="mk-leg-v">{baht(c.total)}</span>
            <div className="mk-leg-bar" style={{ background: categoryArt(c.category.icon).tint }}>
              <motion.i style={{ background: categoryArt(c.category.icon).bar }} initial={{ width: 0 }} animate={{ width: `${Math.max((c.total / top) * 100, 1.5)}%` }} transition={{ ...grow, delay: i * 0.04 }} />
            </div>
            <small>{c.percent}%</small>
          </div>
        ))}
      </div>
    </>
  )
}
