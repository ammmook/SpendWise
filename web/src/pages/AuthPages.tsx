import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useToast } from '../components/Toast'
import { Field, Ico } from '../components/Ui'
import { isDemo, useAuth } from '../lib/auth'

function Brand({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mk-auth-top">
      <motion.svg width="76" height="76" viewBox="0 0 64 64" aria-hidden="true" initial={{ scale: 0.4, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
        <rect width="64" height="64" rx="22" fill="#FF6FA5" /><circle cx="24" cy="28" r="3.4" fill="#2B2350" /><circle cx="40" cy="28" r="3.4" fill="#2B2350" />
        <path d="M23 38q9 9 18 0" fill="none" stroke="#2B2350" strokeWidth="3.4" strokeLinecap="round" /></motion.svg>
      <h1>{title}</h1><p>{sub}</p>
    </div>
  )
}

function Pw({ value, onChange, error, id, autoComplete }: { value: string; onChange: (v: string) => void; error?: boolean; id: string; autoComplete: string }) {
  const [show, setShow] = useState(false)
  return (
    <div className={'mk-input' + (error ? ' err' : '')}><Ico n="lock" size={20} />
      <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder="อย่างน้อย 6 ตัวอักษร" autoComplete={autoComplete} aria-invalid={error} />
      <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}><Ico n={show ? 'eyeOff' : 'eye'} size={20} /></button></div>
  )
}

export function LoginPage() {
  const { signIn } = useAuth(); const nav = useNavigate()
  const loc = useLocation(); const registered = (loc.state as { registeredEmail?: string; from?: { pathname: string } } | null)
  const [email, setEmail] = useState(registered?.registeredEmail ?? (isDemo ? 'mukky@example.com' : '')); const [pw, setPw] = useState(isDemo && !registered?.registeredEmail ? 'mukky1234' : '')
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { await signIn(email.trim(), pw); nav(registered?.from?.pathname ?? '/day', { replace: true }) } catch (x) { setErr((x as Error).message); navigator.vibrate?.([20, 40, 20]) } finally { setBusy(false) }
  }
  return (
    <div className="auth-page"><AuthCard brand={<div className="auth-brand"><Brand2 /></div>}>
      <motion.form className="mk-auth" onSubmit={submit} noValidate animate={err ? { x: [0, -8, 8, -5, 5, 0] } : {}} transition={{ duration: 0.4 }}>
        <Brand title="ยินดีต้อนรับกลับ" sub="เข้าสู่ระบบเพื่อดูเงินของคุณ" />
        {err && <div className="mk-toast bad" role="alert"><span className="tick"><Ico n="x" size={16} /></span>{err}</div>}
        <Field label="อีเมล"><div className={'mk-input' + (err ? ' err' : '')}><Ico n="mail" size={20} /><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></div></Field>
        <Field label="รหัสผ่าน"><Pw id="pw" value={pw} onChange={setPw} error={!!err} autoComplete="current-password" /></Field>
        <button className="mk-btn wide" disabled={busy || !email || !pw}>{busy ? 'กำลังเข้า…' : 'เข้าสู่ระบบ'}</button>
        {isDemo && <p className="mk-help" style={{ textAlign: 'center' }}>โหมดทดลอง · ข้อมูลเก็บในเครื่องนี้เท่านั้น</p>}
        <p className="mk-foot">ยังไม่มีบัญชี? <Link to="/signup"><b>สมัครสมาชิก</b></Link></p>
      </motion.form></AuthCard></div>
  )
}

const score = (p: string) => (p.length >= 6 ? 1 : 0) + (p.length >= 9 ? 1 : 0) + (/\d/.test(p) && /[a-zA-Zก-๙]/.test(p) ? 1 : 0) + (/[^\w\sก-๙]/.test(p) || p.length >= 12 ? 1 : 0)

export function SignupPage() {
  const { signUp } = useAuth(); const nav = useNavigate(); const toast = useToast()
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [ok, setOk] = useState(false)
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const sc = score(pw); const labels = ['', 'อ่อน', 'พอใช้', 'ดี', 'แข็งแรง']
  const valid = name.trim() && /\S+@\S+\.\S+/.test(email) && pw.length >= 6 && ok
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      const r = await signUp(name.trim(), email.trim(), pw)
      toast({ tone: 'ok', text: r.needsConfirm ? 'สมัครสมาชิกสำเร็จ! ยืนยันอีเมลก่อน แล้วเข้าสู่ระบบได้เลย' : 'สมัครสมาชิกสำเร็จ! เข้าสู่ระบบได้เลย' })
      nav('/login', { replace: true, state: { registeredEmail: email.trim() } })
    } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="auth-page"><AuthCard brand={<div className="auth-brand"><Brand2 /></div>}>
      <form className="mk-auth" onSubmit={submit} noValidate>
        <Brand title="สมัครสมาชิก" sub="เริ่มจดได้ในไม่กี่วินาที" />
        {err && <div className="mk-toast bad" role="alert"><span className="tick"><Ico n="x" size={16} /></span>{err}</div>}
        <Field label="ชื่อที่ให้เรียก"><div className="mk-input"><Ico n="user" size={20} /><input value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น มุกกี้" autoComplete="nickname" /></div></Field>
        <Field label="อีเมล"><div className="mk-input"><Ico n="mail" size={20} /><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></div></Field>
        <Field label="รหัสผ่าน"><Pw id="pw" value={pw} onChange={setPw} autoComplete="new-password" /></Field>
        <div className="mk-strength" aria-live="polite">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= sc ? 'on' : ''} style={i <= sc ? { background: sc <= 1 ? 'var(--coral)' : sc === 2 ? 'var(--yellow)' : 'var(--mint)' } : undefined} />)}<span>{labels[sc]}</span></div>
        <label className="mk-check"><button type="button" role="checkbox" aria-checked={ok} aria-label="ยอมรับข้อกำหนด" onClick={() => setOk(!ok)} style={{ all: 'unset', cursor: 'pointer' }}><i style={{ background: ok ? 'var(--ink)' : 'var(--lilac-tint)', color: ok ? '#fff' : 'transparent' }}><Ico n="check" size={16} /></i></button>
          <span>ฉันยอมรับข้อกำหนดการใช้งานและนโยบายความเป็นส่วนตัว</span></label>
        <button className="mk-btn wide" disabled={!valid || busy}>{busy ? 'กำลังสมัคร…' : 'สมัครเลย'}</button>
        <p className="mk-foot">มีบัญชีแล้ว? <Link to="/login"><b>เข้าสู่ระบบ</b></Link></p>
      </form></AuthCard></div>
  )
}

function Brand2() {
  return (<><div className="brand-bubbles"><i /><i /><i /></div><h2>จดง่าย<br />ดูแล้วอยากกลับมาจดอีก</h2><p>รายรับ รายจ่าย และเงินที่เหลือ อยู่ในที่เดียว</p></>)
}
function AuthCard({ brand, children }: { brand: React.ReactNode; children: React.ReactNode }) {
  return (<div className="auth-card">{brand}<div className="auth-form">{children}</div></div>)
}
