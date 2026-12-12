import { AnimatePresence, motion } from 'motion/react'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Ico } from './Ui'

interface T { id: number; text: string; tone: 'ok' | 'bad' | 'info'; action?: { label: string; run: () => void } }
const Ctx = createContext<(t: Omit<T, 'id'>) => void>(() => {})
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<T[]>([])
  const seq = useRef(0)
  const push = useCallback((t: Omit<T, 'id'>) => {
    const id = ++seq.current
    setList((l) => [...l.slice(-1), { ...t, id }])
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), t.action ? 6000 : 3500)
  }, [])
  const drop = (id: number) => setList((l) => l.filter((x) => x.id !== id))
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="toast-host" aria-live="polite">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div key={t.id} layout className={'mk-toast ' + t.tone} initial={{ y: 40, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }}>
              <span className="tick"><Ico n={t.tone === 'bad' ? 'x' : 'check'} size={16} className="tick-i" /></span>
              <span>{t.text}</span>
              {t.action && <button onClick={() => { t.action!.run(); drop(t.id) }}>{t.action.label}</button>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}
