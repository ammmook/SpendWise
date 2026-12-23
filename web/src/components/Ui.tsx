import { animate, useMotionValue, useReducedMotion, useTransform, motion } from 'motion/react'
import { useEffect, type ReactNode } from 'react'
import { categoryArt } from '../lib/categoryArt'
import { baht } from '../lib/format'
import { Mukky } from './Mukky'

const P: Record<string, string> = {
  day: 'M6 5h12a2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2zM4 10h16M9 3v4M15 3v4',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  chart: 'M12 3a9 9 0 109 9h-9zM15.5 3.6a9 9 0 014.9 4.9h-4.9z',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6',
  plus: 'M12 5v14M5 12h14',
  down: 'M6 9l6 6 6-6', right: 'M9 6l6 6-6 6', left: 'M15 6l-6 6 6 6',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-5-5',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  eyeOff: 'M3 3l18 18M10.6 6.1A9.7 9.7 0 0112 5c6 0 10 7 10 7a17 17 0 01-3.2 3.9M6.6 6.7A17 17 0 002 12s4 7 10 7c1.5 0 2.9-.4 4.1-1M9.9 9.9a3 3 0 004.2 4.2',
  swap: 'M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4',
  check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  tag: 'M4 4h8l8 8-8 8-8-8zM8 8h.01', download: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  wallet: 'M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 7l11-3v3M16 14h.01',
  logout: 'M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 8l-4 4 4 4M6 12h10',
  lock: 'M6 11h12a1 1 0 011 1v8a1 1 0 01-1 1H6a1 1 0 01-1-1v-8a1 1 0 011-1zM8 11V8a4 4 0 118 0v3',
  mail: 'M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zM3 7l9 6 9-6',
  mic: 'M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3M9 21h6',
  chat: 'M5 5h14a1 1 0 011 1v9a1 1 0 01-1 1h-7l-4 4v-4H5a1 1 0 01-1-1V6a1 1 0 011-1zM8 10h.01M12 10h.01M16 10h.01',
  send: 'M4 12l16-8-6 16-3-7zM11 13l9-9',
  newchat: 'M12 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-6M18.5 3.5a2.1 2.1 0 013 3L12 16l-4 1 1-4z',
  alert: 'M12 8v5M12 17h.01M12 3l10 18H2z', pen: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
}

export function Ico({ n, size = 22, className }: { n: keyof typeof P | string; size?: number; className?: string }) {
  return (
    <svg className={'mk-ui ' + (className ?? '')} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>
  )
}

/** 3D category picture. `tile` puts it on the category's pale colour, as in list rows. */
export function CatIcon({ k, size = 44, title, tile }: { k: string; size?: number; title?: string; tile?: boolean }) {
  const art = categoryArt(k)
  return <img className={'mk-ic' + (tile ? ' tile' : '')} src={art.src} width={size} height={size} alt={title ?? art.name} draggable={false} style={tile ? { background: art.tint } : undefined} />
}

/** Number that counts up/down to its new value. */
export function Money({ value, signedKind, className }: { value: number; signedKind?: 'income' | 'expense'; className?: string }) {
  const mv = useMotionValue(value)
  const reduce = useReducedMotion()
  const text = useTransform(mv, (v) => (Math.abs(v) < 0.005 ? '' : signedKind ? (signedKind === 'income' ? '+' : '-') : v < 0 ? '-' : '') + baht(v))
  useEffect(() => {
    if (reduce) { mv.set(value); return }
    const c = animate(mv, value, { duration: 0.7, ease: [0.22, 1, 0.36, 1] })
    return () => c.stop()
  }, [value, reduce, mv])
  return <motion.span className={className}>{text}</motion.span>
}

export function Skeleton({ h = 20, w = '100%', r = 12 }: { h?: number; w?: number | string; r?: number }) {
  return <div className="sk" style={{ height: h, width: w, borderRadius: r }} />
}

export function Field({ label, error, help, children }: { label: string; error?: string; help?: string; children: ReactNode }) {
  return (
    <div className="mk-field">
      <label>{label}</label>
      {children}
      {error ? <div className="mk-help err" role="alert">{error}</div> : help ? <div className="mk-help">{help}</div> : null}
    </div>
  )
}

export function Illustration() {
  return <Mukky pose="sleep" move size={280} className="mk-illus" />
}

const MONEY_SIDE: Record<string, string> = { expense: ' out', income: ' in' }

/** Segmented control: the chosen side is ink, except expense (red) and income (green). The pill slides with a plain CSS transform (no layout projection), so it stays smooth on phones. */
export function Seg<T extends string>({ options, value, onChange, label }: { options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void; label?: string }) {
  const i = Math.max(0, options.findIndex(([v]) => v === value))
  return (
    <div className="mk-seg" role="tablist" aria-label={label} style={{ ['--n' as string]: options.length, ['--i' as string]: i }}>
      <span className={'seg-pill' + (MONEY_SIDE[value] ?? '')} aria-hidden="true" />
      {options.map(([v, l]) => (
        <button type="button" key={v} role="tab" aria-selected={v === value} className={(v === value ? 'on' : '') + (MONEY_SIDE[v] ?? '')} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  )
}

/** Percentage ring (used on the hero and the dark teaser). */
export function Ring({ pct, size, r, sw, col, track }: { pct: number; size: number; r: number; sw: number; col: string; track: string }) {
  const c = 2 * Math.PI * r, h = size / 2
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={h} cy={h} r={r} fill="none" stroke={track} strokeWidth={sw} />
      <circle cx={h} cy={h} r={r} fill="none" stroke={col} strokeWidth={sw} strokeLinecap="round" strokeDasharray={`${(c * pct / 100).toFixed(1)} ${c.toFixed(1)}`} transform={`rotate(-90 ${h} ${h})`} />
    </svg>
  )
}
