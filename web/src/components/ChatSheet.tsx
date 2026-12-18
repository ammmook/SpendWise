import { useQueries, useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { ACCOUNTS_KEY } from '../lib/accounts'
import { useAuth } from '../lib/auth'
import { buildChatContext } from '../lib/chatContext'
import { addMonths, todayISO } from '../lib/format'
import { inlineMd } from '../lib/inlineMd'
import { RULES_KEY } from '../lib/recurring'
import { useChat } from '../lib/useChat'
import { Sheet } from './Sheet'
import { MukiAvatar } from './MukiAvatar'
import { Ico } from './Ui'

export const CHAT_SUGGESTIONS = [
  { icon: '🐷', text: 'ถ้าเดือนหน้าอยากออม 5,000 ต้องลดอะไร?' },
  { icon: '🔍', text: 'เดือนนี้ใช้เกินหมวดไหนบ้าง?' },
  { icon: '🥧', text: 'แบ่งเงินเดือนยังไงดี?' },
] as const
const MAX_INPUT = 500

/** Everything typed here lives only while the sheet is open: closing it unmounts ChatBody and its state with it. */
export function ChatSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { api } = useAuth()
  if (!api.chat) return null // demo mode: there is no backend to hold the AI key
  return <Sheet open={open} onClose={onClose} title="คุยกับมุกิมันนี่"><ChatBody chat={api.chat} /></Sheet>
}

function ChatBody({ chat }: { chat: NonNullable<ReturnType<typeof useAuth>['api']['chat']> }) {
  const { api } = useAuth()
  const today = useMemo(todayISO, [])
  const months = useMemo(() => [0, 1, 2].map((n) => addMonths(today.slice(0, 7), -n)), [today])
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const accounts = useQuery({ queryKey: ACCOUNTS_KEY, queryFn: api.accounts, staleTime: 30_000 })
  const rules = useQuery({ queryKey: RULES_KEY, queryFn: api.recurring, staleTime: 30_000 })
  const sums = useQueries({ queries: months.map((m) => ({ queryKey: ['summary', m], queryFn: () => api.summary(m), staleTime: 20_000 })) })

  const ready = !!me.data && !!accounts.data && !!rules.data && sums.every((s) => s.data)
  const failed = me.isError || accounts.isError || rules.isError || sums.some((s) => s.isError)
  const context = useMemo(
    () => (ready ? buildChatContext({ today, profile: me.data!, summaries: sums.map((s) => s.data!), accounts: accounts.data!, rules: rules.data! }) : ''),
    // `sums` is a fresh array every render, so depend on `ready` and the data refs themselves
    [ready, today, me.data, accounts.data, rules.data, ...sums.map((s) => s.data)],
  )

  const { messages, status, error, send, retry, stop, reset } = useChat(chat, context)
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const busy = status === 'loading' || status === 'streaming'
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }) }, [messages, status])

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    if (!ready || busy || !text.trim()) return
    void send(text)
    setText('')
  }

  return (
    <div className="sheet-body chat">
      <div className="chat-head">
        <MukiAvatar size={52} mood={busy ? 'think' : 'happy'} className="muki-float" />
        <div className="chat-who">
          <h2>มุกิมันนี่</h2>
          <small><i className="chat-dot" />นักบัญชีส่วนตัว</small>
        </div>
        {messages.length > 0 && <button type="button" className="chat-new" onClick={reset}><Ico n="newchat" size={16} />New chat</button>}
      </div>
      <p className="chat-note">แชทนี้ไม่ถูกบันทึก ปิดแล้วหายหมด · AI เห็นสรุปรายรับรายจ่ายและแผนออมของคุณ · ไม่ใช่นักวางแผนการเงินมืออาชีพ</p>

      <div className="chat-list" role="log" aria-live="polite" aria-label="บทสนทนา">
        {messages.length === 0 && (
          <div className="chat-empty">
            <div className="chat-hero"><i className="sp s1" /><i className="sp s2" /><i className="sp s3" /><MukiAvatar size={104} full mood="wink" className="muki-float" /></div>
            <div className="chat-hi">ฮัลโหล{me.data?.displayName ? ` ${me.data.displayName}` : ''}~ มุกิมันนี่เอง! 💖<br />วันนี้อยากให้ช่วยดูเรื่องเงินตรงไหนดีนะ</div>
            <div className="chat-sugs">
              {CHAT_SUGGESTIONS.map((s) => (
                <button key={s.text} type="button" className="mk-chip" disabled={!ready} onClick={() => void send(s.text)}><span aria-hidden="true">{s.icon}</span>{s.text}</button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={'chat-row ' + m.role}>
            {m.role === 'assistant' && <MukiAvatar size={34} mood={m.content ? 'happy' : 'think'} className={m.content ? '' : 'muki-float'} />}
            <div className={'chat-msg ' + m.role}>
              {m.content ? (m.role === 'assistant' ? inlineMd(m.content) : m.content) : <span className="chat-typing" role="status" aria-label="มุกิมันนี่กำลังพิมพ์"><i /><i /><i /></span>}
            </div>
          </div>
        ))}
        {error && (
          <div className="chat-err" role="alert">
            <span>{error}</span>
            <button type="button" className="mk-btn sec sm" onClick={() => void retry()}>ลองใหม่</button>
          </div>
        )}
        {failed && <div className="chat-err" role="alert"><span>โหลดข้อมูลการเงินไม่สำเร็จ ลองปิดแล้วเปิดใหม่นะ</span></div>}
        <div ref={end} />
      </div>

      <form className="chat-form" onSubmit={submit}>
        <label className="mk-input chat-input">
          <input value={text} onChange={(e) => setText(e.target.value.slice(0, MAX_INPUT))} placeholder={ready ? 'ถามเรื่องเงิน เช่น ถ้าเดือนหน้า…' : 'กำลังโหลดข้อมูล…'}
            aria-label="ข้อความ" autoFocus enterKeyHint="send" />
        </label>
        {busy
          ? <button type="button" className="mk-iconbtn chat-send" onClick={stop} aria-label="หยุด"><Ico n="x" size={20} /></button>
          : <button type="submit" className="mk-iconbtn chat-send" disabled={!ready || !text.trim()} aria-label="ส่ง"><Ico n="send" size={20} /></button>}
      </form>
    </div>
  )
}
