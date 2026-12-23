import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Mukky } from './Mukky'

interface Props {
  open: boolean; title: string; message?: string
  confirmLabel?: string; cancelLabel?: string; busy?: boolean
  onConfirm: () => void; onCancel: () => void
}

/** "Are you sure?" dialog for destructive actions. Sits above sheets; Esc / scrim / "ไม่ลบ" cancel. */
export function ConfirmDialog({ open, title, message, confirmLabel = 'ลบเลย', cancelLabel = 'ไม่ลบ', busy, onConfirm, onCancel }: Props) {
  useEffect(() => {
    if (!open) return
    // capture + stop so Esc closes only this dialog, not the sheet underneath
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onCancel() } }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [open, onCancel])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="cfm-root" role="alertdialog" aria-modal="true" aria-label={title}>
          <motion.div className="cfm-scrim" onClick={onCancel} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div className="cfm" initial={{ opacity: 0, scale: 0.9, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}>
            <Mukky pose="face-worry" size={132} />
            <h2 className="title">{title}</h2>
            {message && <p className="muted">{message}</p>}
            <div className="ask-btns">
              <button type="button" className="mk-btn soft" onClick={onCancel} autoFocus>{cancelLabel}</button>
              <button type="button" className="mk-btn danger" onClick={onConfirm} disabled={busy}>{busy ? 'กำลังลบ…' : confirmLabel}</button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
