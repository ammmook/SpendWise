import { useQueries } from '@tanstack/react-query'
import { animate, motion, useMotionValue } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../lib/auth'
import { addDays, dayNum, monthOf, parseISO, todayISO, weekdayShort } from '../lib/format'

export const weekStartOf = (iso: string) => addDays(iso, -parseISO(iso).getUTCDay()) // Sunday first
const days = (start: string) => Array.from({ length: 7 }, (_, i) => addDays(start, i))

/**
 * Endless week carousel. The finger drags the previous/current/next weeks together,
 * release snaps with a spring, then the window re-centres without any visible jump.
 */
export function WeekStrip({ selected, onSelect }: { selected: string; onSelect: (iso: string) => void }) {
  const { api } = useAuth()
  const today = todayISO()
  const [start, setStart] = useState(weekStartOf(selected))
  const x = useMotionValue(0)
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(340)
  const dragged = useRef(false)
  const busy = useRef(false)

  useEffect(() => { // follow the selected date when it moves to another week (e.g. via link)
    const s = weekStartOf(selected)
    setStart((cur) => (s >= cur && s <= addDays(cur, 6) ? cur : s))
  }, [selected])

  useEffect(() => {
    const el = box.current; if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  useLayoutEffect(() => { x.set(0); busy.current = false }, [start, x]) // re-centre before paint

  const weeks = useMemo(() => [addDays(start, -7), start, addDays(start, 7)], [start])
  const months = useMemo(() => [...new Set([monthOf(weeks[0]), monthOf(addDays(weeks[2], 6))])], [weeks])
  const data = useQueries({ queries: months.map((m) => ({ queryKey: ['summary', m], queryFn: () => api.summary(m), staleTime: 20_000 })) })
  const has = useMemo(() => {
    const set = new Set<string>()
    data.forEach((q) => q.data?.daily.forEach((d) => (d.expense > 0 || d.income > 0) && set.add(d.date)))
    return set
  }, [data])

  const go = useCallback((dir: -1 | 1) => {
    if (busy.current) return
    busy.current = true
    animate(x, -dir * w, { type: 'spring', stiffness: 380, damping: 38, restDelta: 0.5, onComplete: () => setStart((s) => addDays(s, dir * 7)) })
  }, [w, x])

  return (
    <div className="weeks" ref={box}>
      <motion.div className="weeks-track" style={{ x }} drag="x" dragDirectionLock dragMomentum={false} dragElastic={0}
        dragConstraints={{ left: -w, right: w }}
        onDragStart={() => { dragged.current = true }}
        onDragEnd={(_, i) => {
          setTimeout(() => { dragged.current = false }, 60)
          const off = x.get()
          if (off < -w * 0.22 || i.velocity.x < -450) go(1)
          else if (off > w * 0.22 || i.velocity.x > 450) go(-1)
          else animate(x, 0, { type: 'spring', stiffness: 420, damping: 36 })
        }}>
        {weeks.map((ws, wi) => (
          <div className="week" key={ws} role="group" aria-label={wi === 1 ? 'เลือกวัน' : undefined} aria-hidden={wi !== 1}>
            {days(ws).map((d) => (
              <button key={d} tabIndex={wi === 1 ? 0 : -1} className={'mk-day-chip' + (d === selected ? ' on' : '')} aria-pressed={d === selected}
                aria-label={`${dayNum(d)} ${has.has(d) ? 'มีรายการ' : 'ยังไม่มีรายการ'}${d === today ? ' วันนี้' : ''}`}
                onClick={() => { if (!dragged.current) onSelect(d) }}>
                <small>{weekdayShort(d)}</small><b>{dayNum(d)}</b><i className={'dot' + (has.has(d) ? ' has' : '')} />
                {d === today && <em>วันนี้</em>}
              </button>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  )
}
