import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { SheetLayer, useCoversPage } from './Mukky'
import { Ico } from './Ui'

const useDesktop = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 700px)').matches

// open sheets, last one on top: only that one answers Esc, and the page scrolls again when none is left
const stack: symbol[] = []

/**
 * Bottom sheet (drag handle to dismiss) on phones, centered dialog from 700px up (`mid` = a long list, `wide` = two columns).
 * `full` fills the screen beside the menu, slides up on phones, and draws its own header and close button.
 */
export function Sheet({ open, onClose, title, kind = '', children }: { open: boolean; onClose: () => void; title: string; kind?: '' | 'mid' | 'wide' | 'full'; children: ReactNode }) {
  const controls = useDragControls()
  const desktop = useDesktop()
  const full = kind === 'full'
  useCoversPage(open && !full)
  const id = useRef(Symbol()).current
  useEffect(() => {
    if (!open) return
    stack.push(id)
    document.body.style.overflow = 'hidden'
    return () => { stack.splice(stack.indexOf(id), 1); if (!stack.length) document.body.style.overflow = '' }
  }, [open, id])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && stack[stack.length - 1] === id && onClose()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [open, onClose, id])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={'sheet-root ' + kind} role="dialog" aria-modal={!full || !desktop} aria-label={title}>
          {!full && <motion.div className="sheet-scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}
          <motion.div className="sheet"
            initial={desktop ? { opacity: 0, scale: full ? 1 : 0.94, y: 12 } : { y: '100%' }}
            animate={desktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={desktop ? { opacity: 0, scale: full ? 1 : 0.96 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            drag={desktop ? false : 'y'} dragControls={controls} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => (i.offset.y > 120 || i.velocity.y > 600) && onClose()}>
            <div className="sheet-grab" onPointerDown={(e) => controls.start(e)}><i /></div>
            {full ? children : <><button className="sheet-x mk-iconbtn" onClick={onClose} aria-label="ปิด"><Ico n="x" size={22} /></button><SheetLayer>{children}</SheetLayer></>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
