import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Mukky } from '../components/Mukky'
import { useToast } from '../components/Toast'
import { Field, Ico } from '../components/Ui'
import { isDemo, useAuth } from '../lib/auth'

function Brand({ title, sub }: { title: string; sub: string }) {
  return <div className="mk-auth-top"><h1>{title}</h1><p className="muted">{sub}</p></div>
}

function Problem({ text }: { text: string }) {
  return <div className="auth-err" role="alert"><Ico n="alert" size={20} />{text}</div>
}

function Pw({ value, onChange, error, id, autoComplete }: { value: string; onChange: (v: string) => void; error?: boolean; id: string; autoComplete: string }) {
  const [show, setShow] = useState(false)
  return (
    <div className={'mk-input' + (error ? ' err' : '')}><Ico n="lock" size={20} />
      <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder="อย่างน้อย 6 ตัวอักษร" autoComplete={autoComplete} aria-invalid={error} />
      <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}><Ico n={show ? 'eyeOff' : 'eye'} size={20} /></button></div>
  )
}

const EMAIL = /\S+@\S+\.\S+/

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
    <AuthPage art={<div className="auth-art"><div className="word" aria-hidden="true">Mukky</div><Mukky pose="hero" move pet size={660} alt="Mukky นั่งในกระเป๋าสตางค์ ชูเหรียญ" /></div>}>
      <motion.form className="mk-auth" onSubmit={submit} noValidate animate={err ? { x: [0, -8, 8, -5, 5, 0] } : {}} transition={{ duration: 0.4 }}>
        <Brand title="ยินดีต้อนรับกลับ" sub="เข้าสู่ระบบเพื่อดูเงินของคุณ" />
        {err && <Problem text={err} />}
        <Field label="อีเมล" id="email"><div className={'mk-input' + (err ? ' err' : '')}><Ico n="mail" size={20} /><input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" aria-invalid={!!err} /></div>
          {err && !EMAIL.test(email) && <p className="mk-help err">อีเมลต้องมี @ และ .com เช่น you@example.com</p>}</Field>
        <Field label="รหัสผ่าน" id="pw"><Pw id="pw" value={pw} onChange={setPw} error={!!err} autoComplete="current-password" />
          {err && pw.length < 6 && <p className="mk-help err">รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร</p>}</Field>
        <button className="mk-btn wide" disabled={busy || !email || !pw}>{busy ? 'กำลังเข้า…' : 'เข้าสู่ระบบ'}</button>
        {isDemo && <p className="mk-help" style={{ textAlign: 'center' }}>โหมดทดลอง · ข้อมูลเก็บในเครื่องนี้เท่านั้น</p>}
        <p className="mk-foot">ยังไม่มีบัญชี? <Link to="/signup"><b>สมัครสมาชิก</b></Link></p>
      </motion.form></AuthPage>
  )
}

const score = (p: string) => (p.length >= 6 ? 1 : 0) + (p.length >= 9 ? 1 : 0) + (/\d/.test(p) && /[a-zA-Zก-๙]/.test(p) ? 1 : 0) + (/[^\w\sก-๙]/.test(p) || p.length >= 12 ? 1 : 0)

export function SignupPage() {
  const { signUp } = useAuth(); const nav = useNavigate(); const toast = useToast()
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [ok, setOk] = useState(false)
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const sc = score(pw); const labels = ['', 'อ่อน', 'พอใช้', 'ดี', 'แข็งแรง']
  const valid = name.trim() && EMAIL.test(email) && pw.length >= 6 && ok
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      const r = await signUp(name.trim(), email.trim(), pw)
      toast({ tone: 'ok', text: r.needsConfirm ? 'สมัครสมาชิกสำเร็จ! ยืนยันอีเมลก่อน แล้วเข้าสู่ระบบได้เลย' : 'สมัครสมาชิกสำเร็จ! เข้าสู่ระบบได้เลย' })
      nav('/login', { replace: true, state: { registeredEmail: email.trim() } })
    } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <AuthPage art={<div className="auth-art yellow"><p className="hey">จดง่าย ดูแล้ว<br />อยากกลับมาจดอีก</p><Mukky pose="wave" move pet size={660} alt="Mukky โบกมือทักทาย" /></div>}>
      <form className="mk-auth" onSubmit={submit} noValidate>
        <Brand title="สมัครสมาชิก" sub="เริ่มจดได้ในไม่กี่วินาที" />
        {err && <Problem text={err} />}
        <Field label="ชื่อที่ให้เรียก" id="nick"><div className="mk-input"><Ico n="user" size={20} /><input id="nick" value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น มุกกี้" autoComplete="nickname" /></div></Field>
        <Field label="อีเมล" id="email"><div className="mk-input"><Ico n="mail" size={20} /><input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></div></Field>
        <Field label="รหัสผ่าน" id="pw"><Pw id="pw" value={pw} onChange={setPw} autoComplete="new-password" />
          <div className={'mk-strength' + (sc < 2 ? ' weak' : '')} aria-live="polite">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= sc ? 'on' : ''} />)}<span>{labels[sc]}</span></div>
          <p className="mk-help">{pw.length < 6 ? 'ใช้อย่างน้อย 6 ตัวอักษร' : sc < 4 ? 'เพิ่มสัญลักษณ์ หรือให้ยาวถึง 12 ตัวอักษร จะแข็งแรงขึ้น' : 'รหัสผ่านนี้แข็งแรงแล้ว'}</p></Field>
        <label className="mk-check"><button type="button" role="checkbox" aria-checked={ok} aria-label="ยอมรับข้อกำหนด" onClick={() => setOk(!ok)}><Ico n="check" size={18} /></button>
          <span>ฉันยอมรับข้อกำหนดการใช้งานและนโยบายความเป็นส่วนตัว</span></label>
        <button className="mk-btn wide" disabled={!valid || busy}>{busy ? 'กำลังสมัคร…' : 'สมัครเลย'}</button>
        <p className="mk-foot">มีบัญชีแล้ว? <Link to="/login"><b>เข้าสู่ระบบ</b></Link></p>
      </form></AuthPage>
  )
}

function AuthPage({ art, children }: { art: React.ReactNode; children: React.ReactNode }) {
  return <div className="auth-page">{art}<main className="auth-form">{children}</main></div>
}
