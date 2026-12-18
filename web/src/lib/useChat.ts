import { useCallback, useEffect, useRef, useState } from 'react'
import type { Api, ChatMessage } from './types'

/** How many recent messages go to the AI: keeps free-tier usage small. */
export const CHAT_WINDOW = 10
/** Stays under the server's 8000-character total (chatMaxTotal). */
export const CHAT_MAX_CHARS = 7000
export type ChatStatus = 'idle' | 'loading' | 'streaming' | 'error'

/**
 * Chat state lives in React only: no localStorage, no query cache, no server storage.
 * Closing the sheet, reloading or calling reset() forgets everything.
 */
export function useChat(chat: NonNullable<Api['chat']>, context: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [status, setStatus] = useState<ChatStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const abort = useRef<AbortController | null>(null)
  const ctx = useRef(context)
  ctx.current = context
  const history = useRef<ChatMessage[]>([]) // mirror of `messages` so callbacks never read stale state
  const commit = (m: ChatMessage[]) => { history.current = m; setMessages(m) }

  const run = useCallback(async (asked: ChatMessage[]) => {
    const ac = new AbortController()
    abort.current = ac
    setError(null)
    setStatus('loading')
    commit([...asked, { role: 'assistant', content: '' }])
    // window starts on a user turn so the AI never sees a reply with no question
    let sent = asked.slice(-CHAT_WINDOW)
    while (sent.length > 1 && sent[0].role !== 'user') sent = sent.slice(1)
    // the server rejects more than 8000 characters in total, so drop the oldest turns first
    const size = (m: ChatMessage[]) => m.reduce((n, x) => n + [...x.content].length, 0)
    while (sent.length > 1 && size(sent) > CHAT_MAX_CHARS) sent = sent.slice(1)
    while (sent.length > 1 && sent[0].role !== 'user') sent = sent.slice(1)
    try {
      await chat(sent, ctx.current, (text) => {
        setStatus('streaming')
        const m = history.current
        commit([...m.slice(0, -1), { role: 'assistant', content: m[m.length - 1].content + text }])
      }, ac.signal)
      setStatus('idle')
    } catch (e) {
      const m = history.current
      const last = m[m.length - 1]
      if (last?.role === 'assistant' && !last.content) commit(m.slice(0, -1)) // nothing arrived: drop the empty bubble
      if (ac.signal.aborted) { setStatus('idle'); return } // user pressed stop: keep the partial reply
      setError(e instanceof Error && e.message ? e.message : 'มีบางอย่างผิดพลาด ลองใหม่อีกครั้งนะ')
      setStatus('error')
    } finally {
      if (abort.current === ac) abort.current = null
    }
  }, [chat])

  const send = useCallback(async (text: string) => {
    const t = text.trim()
    if (!t || abort.current) return
    await run([...history.current, { role: 'user', content: t }])
  }, [run])

  const retry = useCallback(async () => {
    if (abort.current) return
    const m = history.current
    if (m.length && m[m.length - 1].role === 'user') await run(m)
  }, [run])

  const stop = useCallback(() => abort.current?.abort(), [])
  const reset = useCallback(() => { abort.current?.abort(); abort.current = null; commit([]); setError(null); setStatus('idle') }, [])
  useEffect(() => () => abort.current?.abort(), [])

  return { messages, status, error, send, retry, stop, reset }
}
