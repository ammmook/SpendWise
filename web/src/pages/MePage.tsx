import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AccountsSheet } from '../components/AccountsSheet'
import { CategoriesSheet } from '../components/CategoriesSheet'
import { Mukky } from '../components/Mukky'
import { RecurringSheet } from '../components/RecurringSheet'
import { SalaryPlanner } from '../components/SalaryPlanner'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { Ico } from '../components/Ui'
import { useAccounts } from '../lib/accounts'
import { isDemo, useAuth } from '../lib/auth'
import { useCategories } from '../lib/categories'
import { monthOf, todayISO } from '../lib/format'
import { useRecurring } from '../lib/recurring'
import type { ProfilePatch } from '../lib/types'

type Edit = null | 'name' | 'password' | 'logout'

export default function MePage() {
  const { api, signOut, changePassword } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const nav = useNavigate()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const { categories } = useCategories()
  const { accounts } = useAccounts()
  const [accOpen, setAccOpen] = useState(false)
  const [rcOpen, setRcOpen] = useState(false)
  const [catOpen, setCatOpen] = useState(false)
  const { rules } = useRecurring()
  const [edit, setEdit] = useState<Edit>(null)
  const [val, setVal] = useState('')
  const patch = useMutation({
    mutationFn: (p: ProfilePatch) => toast.track(api.updateMe(p), { loading: 'กำลังบันทึก…', done: 'บันทึกแล้ว' }),
    onSuccess: () => { qc.invalidateQueries(); setEdit(null) },
  })
  const exp = useMutation({
    mutationFn: () => toast.track(api.exportMonth(monthOf(todayISO())), { loading: 'กำลังส่งออก…', done: ({ filename }) => `ส่งออก ${filename} แล้ว` }),
    onSuccess: ({ blob, filename }) => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); URL.revokeObjectURL(a.href)
    },
  })
  const [curPw, setCurPw] = useState('')
  const pw = useMutation({
    mutationFn: () => toast.track(changePassword(curPw, val), { loading: 'กำลังเปลี่ยนรหัสผ่าน…', done: 'เปลี่ยนรหัสผ่านแล้ว' }),
    onSuccess: () => { setEdit(null); setCurPw('') },
  })
  const p = me.data
  const open = (e: Edit, v = '') => { setVal(v); setEdit(e) }

  return (
    <div className="page">
      <header className="mk-head"><h1 className="title" style={{ margin: 0 }}>ฉัน</h1></header>
      <div className="me-grid">
        <motion.section className="mk-prof" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <Mukky pose="face-wink" move pet size={250} alt="รูปโปรไฟล์" />
          <h2><button onClick={() => open('name', p?.displayName)} aria-label={`แก้ไขชื่อ ${p?.displayName ?? ''}`} title="แก้ไขชื่อ">{p?.displayName ?? '…'}</button></h2>
          <span>{p?.email}</span>
          {p?.stats && (
            <div className="mk-grid2">
              <div className="mk-stat"><div className="mk-stat-top">รายการเดือนนี้</div><div className="mk-stat-num">{p.stats.transactionsThisMonth}</div></div>
              <div className="mk-stat"><div className="mk-stat-top">จดไว้ทั้งหมด</div><div className="mk-stat-num">{p.stats.daysRecorded} วัน</div></div>
            </div>
          )}
        </motion.section>
        <div className="me-right">
        <SalaryPlanner />
        <section>
          <h2>การเงินของฉัน</h2>
          <Row icon="wallet" label="บัญชีของฉัน" value={`${accounts.length} บัญชี`} onClick={() => setAccOpen(true)} />
          <Row icon="repeat" label="รายการประจำ" value={`${rules.length} รายการ`} onClick={() => setRcOpen(true)} />
          <Row icon="tag" label="หมวดหมู่" value={`${categories.length || 12} หมวด`} onClick={() => setCatOpen(true)} />
          <Row icon="download" label="ส่งออก Excel" value={exp.isPending ? 'กำลังสร้าง…' : isDemo ? 'CSV เดือนนี้' : 'เดือนนี้'} onClick={() => exp.mutate()} />
        </section>
        <section>
          <h2>บัญชีผู้ใช้</h2>
          <Row icon="user" label="ข้อมูลส่วนตัว" onClick={() => open('name', p?.displayName)} />
          <Row icon="lock" label="เปลี่ยนรหัสผ่าน" onClick={() => { setCurPw(''); open('password') }} />
          <button className="mk-row out" onClick={() => open('logout')}><span className="ico"><Ico n="logout" size={24} /></span>ออกจากระบบ</button>
        </section>
        </div>
      </div>

      <AccountsSheet open={accOpen} onClose={() => setAccOpen(false)} />
      <RecurringSheet open={rcOpen} onClose={() => setRcOpen(false)} />
      <CategoriesSheet open={catOpen} onClose={() => setCatOpen(false)} />
      <Sheet open={edit === 'name'} onClose={() => setEdit(null)} title="แก้ไขชื่อ">
        <form className="sheet-body" onSubmit={(e) => { e.preventDefault(); val.trim() && patch.mutate({ displayName: val.trim() }) }}>
          <h2 className="title" style={{ margin: 0 }}>ข้อมูลส่วนตัว</h2>
          <div className="mk-field"><label htmlFor="nm">ชื่อที่แสดง</label><div className="mk-input"><input id="nm" value={val} maxLength={60} onChange={(e) => setVal(e.target.value)} autoFocus /></div></div>
          <button className="mk-btn wide" disabled={!val.trim() || patch.isPending}>บันทึกเลย</button>
        </form>
      </Sheet>
      <Sheet open={edit === 'password'} onClose={() => setEdit(null)} title="เปลี่ยนรหัสผ่าน">
        <form className="sheet-body" onSubmit={(e) => { e.preventDefault(); curPw && val.length >= 6 && pw.mutate() }}>
          <h2 className="title" style={{ margin: 0 }}>เปลี่ยนรหัสผ่าน</h2>
          <div className="mk-field"><label htmlFor="cpw">รหัสผ่านปัจจุบัน</label><div className="mk-input"><Ico n="lock" size={22} /><input id="cpw" type="password" value={curPw} autoComplete="current-password" onChange={(e) => setCurPw(e.target.value)} autoFocus /></div></div>
          <div className="mk-field"><label htmlFor="npw">รหัสผ่านใหม่</label><div className="mk-input"><Ico n="lock" size={22} /><input id="npw" type="password" value={val} placeholder="อย่างน้อย 6 ตัวอักษร" autoComplete="new-password" onChange={(e) => setVal(e.target.value)} /></div></div>
          <button className="mk-btn wide" disabled={!curPw || val.length < 6 || pw.isPending}>{pw.isPending ? 'กำลังบันทึก…' : 'บันทึกเลย'}</button>
        </form>
      </Sheet>
      <Sheet open={edit === 'logout'} onClose={() => setEdit(null)} title="ออกจากระบบ">
        <div className="sheet-body confirm keep-x">
          <Mukky pose="face-sleep" move size={132} />
          <h2 className="title" style={{ margin: 0 }}>ออกจากระบบ?</h2>
          <p className="muted" style={{ margin: 0 }}>ข้อมูลของคุณยังอยู่ครบ กลับมาเข้าสู่ระบบได้ทุกเมื่อ</p>
          <div className="ask-btns">
            <button className="mk-btn soft" onClick={() => setEdit(null)}>อยู่ต่อก่อน</button>
            <button className="mk-btn danger" onClick={async () => { await signOut(); qc.clear(); nav('/login', { replace: true }) }}>ออกจากระบบ</button>
          </div>
        </div>
      </Sheet>
    </div>
  )
}

function Row({ icon, label, value, onClick }: { icon: string; label: string; value?: string; onClick: () => void }) {
  return (
    <button className="mk-row" onClick={onClick}><span className="ico"><Ico n={icon} size={24} /></span>{label}
      <span className="val">{value}<Ico n="right" size={18} /></span></button>
  )
}
