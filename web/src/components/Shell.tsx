import { useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useLocation, useOutlet, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { baht, todayISO } from '../lib/format'
import type { Tx } from '../lib/types'
import { AddSheet } from './AddSheet'
import { ChatSheet } from './ChatSheet'
import { Mukky } from './Mukky'
import { Ico, Money } from './Ui'

const TABS = [
  { to: '/day', label: 'รายวัน', icon: 'day' },
  { to: '/transactions', label: 'รายการ', icon: 'list' },
  { to: '/summary', label: 'สรุปเดือน', icon: 'chart' },
  { to: '/me', label: 'ฉัน', icon: 'user' },
] as const

export interface ShellCtx { openAdd(opts?: { date?: string }): void; editTx(t: Tx): void }

/** Mukky keeps talking; the bubble in the corner says it is a chat. */
const ChatFace = () => (
  <span className="chat-face">
    <Mukky pose="chat-talk" move size={54} />
    <i><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path fill="#fff" d="M12 3.5c5.2 0 9.3 3.5 9.3 8s-4.1 8-9.3 8c-.9 0-1.8-.1-2.6-.3l-4.2 2.2c-.5.3-1-.2-.9-.7l.7-3.7C3.4 15.6 2.7 13.6 2.7 11.5c0-4.5 4.1-8 9.3-8z" />
      <g fill="var(--ink)"><circle cx="7.8" cy="11.5" r="1.5" /><circle cx="12" cy="11.5" r="1.5" /><circle cx="16.2" cy="11.5" r="1.5" /></g>
    </svg></i>
  </span>
)

export function Shell() {
  const loc = useLocation()
  const outlet = useOutlet()
  const { api } = useAuth()
  const [sp] = useSearchParams()
  const qc = useQueryClient()
  // opening the app lets the server turn due recurring rules into real entries (GET /me); then refresh what was already loaded
  useEffect(() => { api.me().then(() => qc.invalidateQueries()).catch(() => {}) }, [api, qc])
  const [chatOpen, setChatOpen] = useState(false)
  const [sheet, setSheet] = useState<{ open: boolean; editing: Tx | null; date?: string }>({ open: false, editing: null })
  const month = sp.get('m') ?? todayISO().slice(0, 7)
  const sum = useQuery({ queryKey: ['summary', todayISO().slice(0, 7)], queryFn: () => api.summary(todayISO().slice(0, 7)) })

  const ctx = useMemo<ShellCtx>(() => ({
    openAdd: (o) => setSheet({ open: true, editing: null, date: o?.date }),
    editTx: (t) => setSheet({ open: true, editing: t }),
  }), [])
  const close = useCallback(() => setSheet((s) => ({ ...s, open: false })), [])
  void month

  const nav = (cls: string) => TABS.map((t) => (
    <NavLink key={t.to} to={t.to} className={({ isActive }) => cls + (isActive ? ' on' : '')}><Ico n={t.icon} size={24} />{t.label}</NavLink>
  ))

  return (
    <div className={'app' + (sheet.open ? ' adding' : '')}>
      {/* the add page leaves this menu in view, so a link in it also closes that page */}
      <aside className="side" aria-label="เมนูหลัก" onClick={(e) => { if ((e.target as Element).closest('a')) close() }}>
        <Link to="/day" className="side-logo" aria-label="Mukky Money หน้ารายวัน"><Mukky pose="face-smile" size={48} /><span>Mukky Money</span></Link>
        <button className="mk-btn wide side-add" onClick={() => ctx.openAdd()} aria-label="เพิ่มรายการ"><Ico n="plus" size={26} /><span>เพิ่มรายการ</span></button>
        <nav className="side-nav">{nav('dnav')}</nav>
        {api.chat && <button type="button" className="side-chat" onClick={() => setChatOpen(true)} aria-label="คุยกับมุกิมันนี่"><ChatFace /><span>คุยกับมุกิมันนี่</span></button>}
        <Link to="/summary" className="side-bal">คงเหลือเดือนนี้<b>{sum.data ? <Money value={sum.data.balance} /> : baht(0)}</b></Link>
      </aside>

      <main className="main" inert={sheet.open}>
        <motion.div key={loc.pathname.split('/')[1]} className="route"
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>
          <ShellContext.Provider value={ctx}>{outlet}</ShellContext.Provider>
        </motion.div>
      </main>

      {api.chat && <button type="button" className="chat-fab" onClick={() => setChatOpen(true)} aria-label="คุยกับมุกิมันนี่"><ChatFace /></button>}

      <nav className="mk-nav bottom" aria-label="เมนูหลัก">
        {nav('mk-nav-it').slice(0, 2)}
        <motion.button className="mk-fab" onClick={() => ctx.openAdd()} aria-label="เพิ่มรายการ" whileTap={{ scale: 0.88, rotate: 90 }} whileHover={{ scale: 1.05 }}><Ico n="plus" size={26} /></motion.button>
        {nav('mk-nav-it').slice(2)}
      </nav>

      <ChatSheet open={chatOpen} onClose={() => setChatOpen(false)} />
      <AddSheet open={sheet.open} onClose={close} editing={sheet.editing} defaultDate={sheet.date} />
    </div>
  )
}

import { createContext, useContext } from 'react'
export const ShellContext = createContext<ShellCtx>({ openAdd() {}, editTx() {} })
export const useShell = () => useContext(ShellContext)
