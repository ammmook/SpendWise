import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { SheetLayer, useCoversPage } from './Mukky'
import { Ico } from './Ui'

const useDesktop = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 700px)').matches

/** Bottom sheet (drag handle to dismiss) on phones, centered dialog from 700px up. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const controls = useDragControls()
  const desktop = useDesktop()
  useCoversPage(open)
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="sheet-root" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="sheet-scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div className="sheet"
            initial={desktop ? { opacity: 0, scale: 0.94, y: 12 } : { y: '100%' }}
            animate={desktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={desktop ? { opacity: 0, scale: 0.96 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            drag={desktop ? false : 'y'} dragControls={controls} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => (i.offset.y > 120 || i.velocity.y > 600) && onClose()}>
            <div className="sheet-grab" onPointerDown={(e) => controls.start(e)}><i /></div>
            <button className="sheet-x mk-iconbtn" onClick={onClose} aria-label="ปิด"><Ico n="x" size={20} /></button>
            <SheetLayer>{children}</SheetLayer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
