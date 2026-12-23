import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Account } from '../lib/accounts'
import { amountWidth } from '../lib/format'
import type { Category, Kind } from '../lib/types'
import { parseVoice, type VoiceDraft } from '../lib/voice'
import { Mukky } from './Mukky'
import { PassbookIcon } from './PassbookArt'
import { CatIcon, Ico } from './Ui'

interface Rec { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start(): void; stop(): void }
const getSR = (): (new () => Rec) | undefined => {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

interface Props { categories: Category[]; accounts: Account[]; onApply: (d: VoiceDraft) => void; onCancel: () => void }

const TIPS = ['กาแฟ 65 บาท', 'เงินเดือนเข้า 30000', 'ค่าแท็กซี่ 120 จากเงินสด']

/** Speak-to-add panel, in its own window over the add page. Listens → transcript → parsed chips → confirm. */
export function VoiceEntry({ categories, accounts, onApply, onCancel }: Props) {
  const [listening, setListening] = useState(false)
  const [text, setText] = useState('')
  const recRef = useRef<Rec | null>(null)
  const supported = typeof window !== 'undefined' && !!getSR()
  const draft = useMemo(() => parseVoice(text, categories, accounts), [text, categories, accounts])
  // the user can fix anything the parser guessed; overrides reset whenever the transcript changes
  const [ov, setOv] = useState<{ kind?: Kind; amount?: string; cat?: string; acc?: string }>({})
  const [pick, setPick] = useState<null | 'cat' | 'acc'>(null)
  const done = !listening && text.trim().length > 0
  const kind = ov.kind ?? draft.kind
  const amountStr = ov.amount ?? (draft.amount > 0 ? String(draft.amount) : '')
  const catKey = ov.cat ?? draft.categoryKey
  const accId = ov.acc ?? draft.accountId
  const cat = categories.find((c) => c.key === catKey && c.kind === kind)
  const acc = accounts.find((a) => a.id === accId)
  const ready = Number(amountStr) > 0
  const stop = () => { recRef.current?.stop(); setListening(false) }
  // typing or picking an example takes over from the microphone
  const changeText = (v: string) => { if (recRef.current) recRef.current.onresult = null; stop(); setText(v); setOv({}); setPick(null) }

  const start = () => {
    const SR = getSR()
    if (!SR) return
    const r = new SR()
    r.lang = 'th-TH'; r.interimResults = true
    r.onresult = (e) => { setOv({}); setText(Array.from(e.results).map((x) => x[0].transcript).join(' ')) }
    r.onend = () => setListening(false)
    r.onerror = () => setListening(false)
    recRef.current = r; setText(''); setOv({}); setPick(null); setListening(true); navigator.vibrate?.(10); r.start()
  }
  useEffect(() => () => recRef.current?.stop(), [])

  return (
    <div className="sheet-body voice">
      <h2 className="title" style={{ margin: 0 }}>พูดเพื่อจด</h2>
      <div className="duo">
      <div className={'vstage' + (done ? ' ' + kind : '')}>
        <Mukky pose="mic" move={listening} size={250} pet beat={listening ? 1 : 0} />
        <motion.button type="button" className={'voice-mic' + (listening ? ' on' : '')} onClick={listening ? stop : start} disabled={!supported}
          aria-label={listening ? 'หยุดฟัง' : 'เริ่มพูด'} whileTap={{ scale: 0.94 }}><Ico n="mic" size={36} /></motion.button>
        <p aria-live="polite">{listening ? 'กำลังฟัง… พูดได้เลย' : supported ? 'แตะไมค์แล้วพูด' : 'เบราว์เซอร์นี้ยังไม่รองรับเสียง — พิมพ์ข้อความด้านล่างแทนได้'}</p>
      </div>

      <div className="voice-right">
      <div className="mk-field">
        <label htmlFor="vt">ที่ฟังได้</label>
        <div className="mk-input"><input id="vt" value={text} placeholder="เช่น “ข้าวมันไก่ 60 บาท”" onChange={(e) => changeText(e.target.value)} /></div>
      </div>
      {!done && (
        <div className="mk-field">
          <b className="lab">ลองพูด</b>
          <div className="vr-meta tips">{TIPS.map((t) => <button type="button" key={t} className="mk-chip" onClick={() => changeText(t)}>{t}</button>)}</div>
        </div>
      )}

      <AnimatePresence>
        {done && (
          <motion.div className={'vr ' + kind} initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }} aria-live="polite">
            <div className="vr-kind" role="group" aria-label="ประเภท">
              <button type="button" className={'exp' + (kind === 'expense' ? ' on' : '')} aria-pressed={kind === 'expense'} onClick={() => setOv({ ...ov, kind: 'expense', cat: '' })}>รายจ่าย</button>
              <button type="button" className={'inc' + (kind === 'income' ? ' on' : '')} aria-pressed={kind === 'income'} onClick={() => setOv({ ...ov, kind: 'income', cat: '' })}>รายรับ</button>
            </div>

            <label className="vr-amt">
              <span className="sign">{kind === 'income' ? '+' : '-'}฿</span>
              <input inputMode="decimal" placeholder="0" value={amountStr} aria-label="จำนวนเงิน" style={{ width: amountWidth(amountStr) }}
                onChange={(e) => /^\d{0,9}(\.\d{0,2})?$/.test(e.target.value) && setOv({ ...ov, amount: e.target.value })} />
            </label>

            <div className="vr-meta">
              <button type="button" className={'vr-chip' + (cat ? '' : ' miss')} onClick={() => setPick(pick === 'cat' ? null : 'cat')} aria-expanded={pick === 'cat'}>
                {cat ? <><CatIcon k={cat.key} size={34} />{cat.name}</> : 'เลือกหมวดหมู่'}
              </button>
              {acc && (
                <span className="vr-chip acc">
                  <PassbookIcon tone={acc.tone} size={34} />{acc.name}
                  <button type="button" className="vr-x" aria-label="ไม่ระบุบัญชี" onClick={() => setOv({ ...ov, acc: '' })}><Ico n="x" size={14} /></button>
                </span>
              )}
              {!acc && accounts.length > 0 && <button type="button" className="vr-chip ghost" onClick={() => setPick(pick === 'acc' ? null : 'acc')} aria-expanded={pick === 'acc'}><Ico n="plus" size={16} />บัญชี</button>}
            </div>

            <AnimatePresence initial={false}>
              {pick && (
                <motion.div className="vr-pick" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  {pick === 'cat'
                    ? categories.filter((c) => c.kind === kind).map((c) => (
                      <button type="button" key={c.id} className={'vr-chip' + (c.key === catKey ? ' on' : '')} onClick={() => { setOv({ ...ov, cat: c.key }); setPick(null) }}><CatIcon k={c.key} size={34} />{c.name}</button>))
                    : accounts.map((a) => (
                      <button type="button" key={a.id} className="vr-chip" onClick={() => { setOv({ ...ov, acc: a.id }); setPick(null) }}><PassbookIcon tone={a.tone} size={34} />{a.name}</button>))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="add-acts">
        <button type="button" className="mk-btn wide" disabled={!ready} onClick={() => onApply({ kind, amount: Number(amountStr), categoryKey: cat?.key ?? '', accountId: accId, title: draft.title })}>ใช้ข้อมูลนี้</button>
        <button type="button" className="mk-btn ghost wide" onClick={onCancel}>พิมพ์เอง</button>
      </div>
      </div>
      </div>
    </div>
  )
}
