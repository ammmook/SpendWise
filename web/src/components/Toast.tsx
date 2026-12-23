import { AnimatePresence, motion } from 'motion/react'
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { Mukky } from './Mukky'

export interface ToastBody { text: string; tone: 'ok' | 'bad' | 'info' | 'loading'; action?: { label: string; run: () => void } }
interface T extends ToastBody { id: number }

/** What a finished action says: a plain string (green) or a full toast (e.g. with an undo button). */
export type Done<R> = string | ToastBody | ((r: R) => string | ToastBody)

export interface Toaster {
  (t: ToastBody): number
  /** Shows "กำลัง…" while the promise runs, then turns the same toast into the result (or the error). */
  track<R>(p: Promise<R>, o: { loading: string; done: Done<R> }): Promise<R>
}

const FACE = { ok: 'face-joy', bad: 'face-worry', info: 'face-smile' } as const

const idle = Object.assign(() => 0, { track: <R,>(p: Promise<R>) => p }) as Toaster
const Ctx = createContext<Toaster>(idle)
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<T[]>([])
  const seq = useRef(0)
  const timers = useRef(new Map<number, number>())
  const drop = useCallback((id: number) => { window.clearTimeout(timers.current.get(id)); timers.current.delete(id); setList((l) => l.filter((x) => x.id !== id)) }, [])
  const show = useCallback((t: ToastBody, id = ++seq.current) => {
    // a replaced toast keeps its place; at most two are on screen
    setList((l) => (l.some((x) => x.id === id) ? l.map((x) => (x.id === id ? { ...t, id } : x)) : [...l.slice(-1), { ...t, id }]))
    window.clearTimeout(timers.current.get(id))
    timers.current.set(id, window.setTimeout(() => drop(id), t.tone === 'loading' ? 30_000 : t.action ? 6000 : 3500))
    return id
  }, [drop])
  const toaster = useMemo<Toaster>(() => Object.assign((t: ToastBody) => show(t), {
    async track<R>(p: Promise<R>, o: { loading: string; done: Done<R> }) {
      const id = show({ tone: 'loading', text: o.loading })
      try {
        const r = await p
        const d = typeof o.done === 'function' ? o.done(r) : o.done
        show(typeof d === 'string' ? { tone: 'ok', text: d } : d, id)
        return r
      } catch (e) {
        show({ tone: 'bad', text: e instanceof Error ? e.message : 'มีบางอย่างผิดพลาด ลองใหม่อีกครั้งนะ' }, id)
        throw e
      }
    },
  }), [show])
  return (
    <Ctx.Provider value={toaster}>
      {children}
      <div className="toast-host" aria-live="polite">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div key={t.id} layout className={'mk-toast ' + t.tone} initial={{ y: 40, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }}>
              {t.tone === 'loading'
                ? <span className="spin" role="status" aria-label="กำลังทำงาน" />
                : <Mukky pose={FACE[t.tone]} size={56} />}
              <span>{t.text}</span>
              {t.action && <button onClick={() => { t.action!.run(); drop(t.id) }}>{t.action.label}</button>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}
