import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { Ico } from '../components/Ui'
import { isDemo, useAuth } from '../lib/auth'
import { baht, monthOf, todayISO } from '../lib/format'
import type { ProfilePatch } from '../lib/types'

type Edit = null | 'name' | 'budget' | 'password' | 'logout'

export default function MePage() {
  const { api, signOut, changePassword } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const nav = useNavigate()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const cats = useQuery({ queryKey: ['cats'], queryFn: api.categories, staleTime: Infinity })
  const [edit, setEdit] = useState<Edit>(null)
  const [val, setVal] = useState('')
  const patch = useMutation({
    mutationFn: (p: ProfilePatch) => api.updateMe(p),
    onSuccess: () => { qc.invalidateQueries(); setEdit(null) },
    onError: (e: Error) => toast({ tone: 'bad', text: e.message }),
  })
  const exp = useMutation({
    mutationFn: () => api.exportMonth(monthOf(todayISO())),
    onSuccess: ({ blob, filename }) => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); URL.revokeObjectURL(a.href)
      toast({ tone: 'ok', text: `ส่งออก ${filename} แล้ว` })
    },
    onError: (e: Error) => toast({ tone: 'bad', text: e.message }),
  })
  const [curPw, setCurPw] = useState('')
  const pw = useMutation({
    mutationFn: () => changePassword(curPw, val),
    onSuccess: () => { setEdit(null); setCurPw(''); toast({ tone: 'ok', text: 'เปลี่ยนรหัสผ่านแล้ว' }) },
    onError: (e: Error) => toast({ tone: 'bad', text: e.message }),
  })
  const p = me.data
  const open = (e: Edit, v = '') => { setVal(v); setEdit(e) }
  const parsed = Number(val)

  return (
    <div className="page">
      <motion.div className="mk-prof" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="mk-avatar">
          <svg viewBox="0 0 64 64" width="104" height="104" role="img" aria-label="รูปโปรไฟล์"><rect width="64" height="64" rx="22" fill="#FFE9F2" />
            <circle cx="32" cy="34" r="19" fill="#fff" stroke="#FFB0CC" strokeWidth="2.5" /><circle cx="25.5" cy="32" r="2.2" fill="#2B2350" /><circle cx="38.5" cy="32" r="2.2" fill="#2B2350" />
            <ellipse cx="21" cy="38" rx="3.2" ry="2" fill="#FF7BA9" opacity=".55" /><ellipse cx="43" cy="38" rx="3.2" ry="2" fill="#FF7BA9" opacity=".55" />
            <path d="M27.5 39q4.5 4.8 9 0" fill="none" stroke="#2B2350" strokeWidth="2" strokeLinecap="round" /></svg>
          <button onClick={() => open('name', p?.displayName)} aria-label="แก้ไขชื่อ"><Ico n="pen" size={18} /></button>
        </div>
        <b>{p?.displayName ?? '…'}</b><span>{p?.email}</span>
        <div className="mk-minis">
          <div className="mk-stat violet"><div className="mk-stat-top">เดือนนี้</div><div className="mk-stat-num">{p?.stats?.transactionsThisMonth ?? 0} <small>รายการ</small></div></div>
          <div className="mk-stat orange"><div className="mk-stat-top">จดแล้ว</div><div className="mk-stat-num">{p?.stats?.daysRecorded ?? 0} <small>วัน</small></div></div>
        </div>
      </motion.div>

      <div className="me-groups">
        <div className="mk-menu">
          <Row icon="tag" bg="var(--pink-tint)" label="หมวดหมู่" value={`${cats.data?.length ?? 12} หมวด`} onClick={() => toast({ tone: 'info', text: 'หมวดหมู่เริ่มต้น 12 หมวด แก้ไขเองได้เร็วๆ นี้' })} />
          <Row icon="wallet" bg="var(--yellow-tint)" label="งบประมาณ" value={p?.monthlyBudget ? baht(p.monthlyBudget) : 'ยังไม่ตั้ง'} onClick={() => open('budget', p?.monthlyBudget ? String(p.monthlyBudget) : '')} />
          <div className="mk-row"><span className="ico" style={{ background: 'var(--sky-tint)' }}><Ico n="bell" size={20} /></span>เตือนให้จดทุกวัน
            <button className={'mk-switch' + (p?.dailyReminder ? ' on' : '')} role="switch" aria-checked={!!p?.dailyReminder} aria-label="เตือนให้จดทุกวัน"
              onClick={() => { navigator.vibrate?.(8); patch.mutate({ dailyReminder: !p?.dailyReminder }) }} /></div>
          <Row icon="download" bg="var(--mint-tint)" label="ส่งออก Excel" value={exp.isPending ? 'กำลังสร้าง…' : isDemo ? 'CSV เดือนนี้' : 'เดือนนี้'} onClick={() => exp.mutate()} />
        </div>
        <div className="mk-menu">
          <Row icon="user" bg="var(--violet-tint)" label="ข้อมูลส่วนตัว" onClick={() => open('name', p?.displayName)} />
          <Row icon="lock" bg="var(--lilac-tint)" label="เปลี่ยนรหัสผ่าน" onClick={() => { setCurPw(''); open('password') }} />
          <button className="mk-row out" onClick={() => open('logout')}><span className="ico" style={{ background: 'var(--coral-tint)' }}><Ico n="logout" size={20} /></span>ออกจากระบบ</button>
        </div>
      </div>

      <Sheet open={edit === 'name'} onClose={() => setEdit(null)} title="แก้ไขชื่อ">
        <form className="sheet-body" onSubmit={(e) => { e.preventDefault(); val.trim() && patch.mutate({ displayName: val.trim() }) }}>
          <h2 className="title" style={{ margin: 0 }}>ข้อมูลส่วนตัว</h2>
          <div className="mk-field"><label htmlFor="nm">ชื่อที่แสดง</label><div className="mk-input"><input id="nm" value={val} maxLength={60} onChange={(e) => setVal(e.target.value)} autoFocus /></div></div>
          <button className="mk-btn wide" disabled={!val.trim() || patch.isPending}>บันทึกเลย</button>
        </form>
      </Sheet>
      <Sheet open={edit === 'budget'} onClose={() => setEdit(null)} title="ตั้งงบประมาณ">
        <form className="sheet-body" onSubmit={(e) => { e.preventDefault(); parsed > 0 && patch.mutate({ monthlyBudget: parsed }) }}>
          <h2 className="title" style={{ margin: 0 }}>งบประมาณต่อเดือน</h2>
          <div className="mk-field"><label htmlFor="bg">จำนวนเงิน (บาท)</label><div className="mk-input"><span>฿</span><input id="bg" inputMode="decimal" value={val} placeholder="เช่น 15000" autoFocus
            onChange={(e) => /^\d{0,9}(\.\d{0,2})?$/.test(e.target.value) && setVal(e.target.value)} /></div></div>
          <button className="mk-btn wide" disabled={!(parsed > 0) || patch.isPending}>บันทึกเลย</button>
          {p?.monthlyBudget ? <button type="button" className="mk-btn ghost wide" onClick={() => patch.mutate({ monthlyBudget: null })}>ไม่ตั้งงบแล้ว</button> : null}
        </form>
      </Sheet>
      <Sheet open={edit === 'password'} onClose={() => setEdit(null)} title="เปลี่ยนรหัสผ่าน">
        <form className="sheet-body" onSubmit={(e) => { e.preventDefault(); curPw && val.length >= 6 && pw.mutate() }}>
          <h2 className="title" style={{ margin: 0 }}>เปลี่ยนรหัสผ่าน</h2>
          <div className="mk-field"><label htmlFor="cpw">รหัสผ่านปัจจุบัน</label><div className="mk-input"><input id="cpw" type="password" value={curPw} autoComplete="current-password" onChange={(e) => setCurPw(e.target.value)} autoFocus /></div></div>
          <div className="mk-field"><label htmlFor="npw">รหัสผ่านใหม่</label><div className="mk-input"><input id="npw" type="password" value={val} placeholder="อย่างน้อย 6 ตัวอักษร" autoComplete="new-password" onChange={(e) => setVal(e.target.value)} /></div></div>
          <button className="mk-btn wide" disabled={!curPw || val.length < 6 || pw.isPending}>{pw.isPending ? 'กำลังบันทึก…' : 'บันทึกเลย'}</button>
        </form>
      </Sheet>
      <Sheet open={edit === 'logout'} onClose={() => setEdit(null)} title="ออกจากระบบ">
        <div className="sheet-body">
          <h2 className="title" style={{ margin: 0 }}>ออกจากระบบ?</h2>
          <p className="muted" style={{ margin: 0 }}>ข้อมูลของคุณยังอยู่ครบ กลับมาเข้าสู่ระบบได้ทุกเมื่อ</p>
          <button className="mk-btn wide danger" onClick={async () => { await signOut(); qc.clear(); nav('/login', { replace: true }) }}>ออกจากระบบ</button>
          <button className="mk-btn soft wide" onClick={() => setEdit(null)}>อยู่ต่อก่อน</button>
        </div>
      </Sheet>
    </div>
  )
}

function Row({ icon, bg, label, value, onClick }: { icon: string; bg: string; label: string; value?: string; onClick: () => void }) {
  return (
    <button className="mk-row" onClick={onClick}><span className="ico" style={{ background: bg }}><Ico n={icon} size={20} /></span>{label}
      <span className="val">{value}<Ico n="right" size={18} /></span></button>
  )
}
