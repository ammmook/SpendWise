import { useQueries } from '@tanstack/react-query'
import { animate, motion, useMotionValue } from 'motion/react'
import type { PointerEvent as RPointerEvent } from 'react'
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
  const { has, spent, max } = useMemo(() => {
    const set = new Set<string>(), sp = new Map<string, number>()
    data.forEach((q) => q.data?.daily.forEach((d) => { if (d.expense > 0 || d.income > 0) set.add(d.date); sp.set(d.date, d.expense) }))
    const wk = weeks.flatMap(days)
    return { has: set, spent: sp, max: Math.max(1, ...wk.map((d) => sp.get(d) ?? 0)) }
  }, [data, weeks])

  const go = useCallback((dir: -1 | 1) => {
    busy.current = true
    const next = () => setStart((s) => addDays(s, dir * 7))
    // setStart runs exactly once, whether the spring finishes or gets interrupted; `busy` is released when `start` changes
    let done = false
    const finish = () => { if (!done) { done = true; next() } }
    animate(x, -dir * w, { type: 'spring', stiffness: 380, damping: 38, restDelta: 0.5, onComplete: finish })
    setTimeout(finish, 700) // safety net so a cancelled animation can never leave the strip stuck
  }, [w, x])

  // Own swipe handling (instead of framer's drag): predictable on touch screens and nothing to get out of sync after re-centring.
  const g = useRef<{ id: number; x0: number; y0: number; x: number; t: number; v: number; on: boolean } | null>(null)
  const onDown = (e: RPointerEvent) => {
    if (busy.current || (e.pointerType === 'mouse' && e.button !== 0)) return
    g.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, t: e.timeStamp, v: 0, on: false }
  }
  const onMove = (e: RPointerEvent) => {
    const s = g.current; if (!s || s.id !== e.pointerId) return
    if (!s.on) {
      const dx = e.clientX - s.x0, dy = e.clientY - s.y0
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return
      s.on = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) // capture only once it is a swipe, so taps still reach the day buttons
    }
    const dt = Math.max(1, e.timeStamp - s.t)
    s.v = (e.clientX - s.x) / dt * 1000; s.x = e.clientX; s.t = e.timeStamp
    x.set(Math.max(-w, Math.min(w, e.clientX - s.x0)))
  }
  const onUp = (e: RPointerEvent) => {
    const s = g.current; if (!s || s.id !== e.pointerId) return
    g.current = null
    if (!s.on) return
    const off = x.get()
    if (off < -w * 0.22 || s.v < -450) go(1)
    else if (off > w * 0.22 || s.v > 450) go(-1)
    else animate(x, 0, { type: 'spring', stiffness: 420, damping: 36 })
  }

  return (
    <div className="weeks" ref={box}>
      <motion.div className="weeks-track" style={{ x }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        {weeks.map((ws, wi) => (
          <div className="week" key={ws} role="group" aria-label={wi === 1 ? 'เลือกวัน' : undefined} aria-hidden={wi !== 1}>
            {days(ws).map((d) => (
              <button key={d} tabIndex={wi === 1 ? 0 : -1} className={'mk-day-chip' + (d === selected ? ' on' : '')} aria-pressed={d === selected}
                aria-label={`${dayNum(d)} ${has.has(d) ? 'มีรายการ' : 'ยังไม่มีรายการ'}${d === today ? ' วันนี้' : ''}`}
                onClick={() => onSelect(d)}>
                <small>{weekdayShort(d)}</small><b>{dayNum(d)}</b><span className="bar"><i style={{ height: `${(spent.get(d) ?? 0) > 0 ? Math.max(((spent.get(d) ?? 0) / max) * 100, 12) : 0}%` }} /></span>
                {d === today && <em>วันนี้</em>}
              </button>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  )
}
