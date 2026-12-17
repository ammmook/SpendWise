import { useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { NavLink, useLocation, useOutlet, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { baht, todayISO } from '../lib/format'
import type { Tx } from '../lib/types'
import { AddSheet } from './AddSheet'
import { ChatSheet } from './ChatSheet'
import { MukiAvatar } from './MukiAvatar'
import { Ico, Money } from './Ui'

const TABS = [
  { to: '/day', label: 'รายวัน', icon: 'day' },
  { to: '/transactions', label: 'รายการ', icon: 'list' },
  { to: '/summary', label: 'สรุปเดือน', icon: 'chart' },
  { to: '/me', label: 'ฉัน', icon: 'user' },
] as const
const order = (p: string) => TABS.findIndex((t) => p.startsWith(t.to))

export interface ShellCtx { openAdd(opts?: { date?: string }): void; editTx(t: Tx): void }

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
    <NavLink key={t.to} to={t.to} className={({ isActive }) => cls + (isActive ? ' on' : '')}>
      {cls === 'mk-nav-it' ? <span className="nav-ico">{order(loc.pathname) === TABS.indexOf(t) && <motion.i layoutId="navpill" className="nav-pill" transition={{ type: 'spring', stiffness: 500, damping: 34 }} />}<Ico n={t.icon} size={22} /></span> : <Ico n={t.icon} size={22} />}
      {t.label}
    </NavLink>
  ))

  return (
    <div className="app">
      <aside className="side" aria-label="เมนูหลัก">
        <div className="side-logo"><span className="logo-dot" />Mukky Money</div>
        <button className="mk-btn wide" onClick={() => ctx.openAdd()}><Ico n="plus" size={20} />เพิ่มรายการ</button>
        <nav className="side-nav">{nav('dnav')}</nav>
        {api.chat && <button type="button" className="mk-btn sec wide" onClick={() => setChatOpen(true)}><MukiAvatar size={28} />คุยกับมุกิมันนี่</button>}
        <div className="side-bal">
          <small>คงเหลือเดือนนี้</small>
          <b>{sum.data ? <Money value={sum.data.balance} /> : baht(0)}</b>
          {sum.data && <div className="mk-prog"><i style={{ width: `${Math.min(sum.data.spentPercent, 100)}%` }} /></div>}
        </div>
      </aside>

      <main className="main">
        <motion.div key={loc.pathname.split('/')[1]} className="route"
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>
          <ShellContext.Provider value={ctx}>{outlet}</ShellContext.Provider>
        </motion.div>
      </main>

      {api.chat && <button type="button" className="chat-fab" onClick={() => setChatOpen(true)} aria-label="คุยกับมุกิมันนี่"><MukiAvatar size={42} className="muki-float" /></button>}

      <nav className="mk-nav bottom" aria-label="เมนูหลัก">
        {nav('mk-nav-it').slice(0, 2)}
        <motion.button className="mk-fab" onClick={() => ctx.openAdd()} aria-label="เพิ่มรายการ" whileTap={{ scale: 0.88, rotate: 90 }} whileHover={{ scale: 1.05 }}><Ico n="plus" size={28} /></motion.button>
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
