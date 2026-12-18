// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from './realApi'
import type { Api } from './types'
import { CHAT_MAX_CHARS, CHAT_WINDOW, useChat } from './useChat'

type Chat = NonNullable<Api['chat']>
const replying = (...chunks: string[]): Chat => vi.fn(async (_m, _c, onChunk) => { chunks.forEach(onChunk) })

describe('useChat', () => {
  it('appends the user message, then streams the assistant reply into one message', async () => {
    const chat = replying('สวัส', 'ดี')
    const { result } = renderHook(() => useChat(chat, 'CTX'))
    await act(() => result.current.send('  ออมยังไง  '))
    expect(result.current.messages).toEqual([{ role: 'user', content: 'ออมยังไง' }, { role: 'assistant', content: 'สวัสดี' }])
    expect(result.current.status).toBe('idle')
    expect(chat).toHaveBeenCalledWith([{ role: 'user', content: 'ออมยังไง' }], 'CTX', expect.any(Function), expect.any(AbortSignal))
  })

  it('ignores blank input', async () => {
    const chat = replying('x')
    const { result } = renderHook(() => useChat(chat, ''))
    await act(() => result.current.send('   '))
    expect(chat).not.toHaveBeenCalled()
    expect(result.current.messages).toEqual([])
  })

  it(`sends at most the last ${CHAT_WINDOW} messages`, async () => {
    const chat = replying('ok')
    const { result } = renderHook(() => useChat(chat, ''))
    for (let i = 0; i < 8; i++) await act(() => result.current.send('q' + i))
    const sent = (chat as ReturnType<typeof vi.fn>).mock.calls.at(-1)![0]
    expect(sent.length).toBeLessThanOrEqual(CHAT_WINDOW)
    expect(sent.length).toBeGreaterThanOrEqual(CHAT_WINDOW - 1)
    expect(sent.at(-1)).toEqual({ role: 'user', content: 'q7' })
    expect(sent[0].role).toBe('user') // never starts mid-turn on an assistant message
  })

  it('drops the oldest turns so the total stays under the server limit', async () => {
    const long = 'ก'.repeat(2500)
    const chat = replying(long)
    const { result } = renderHook(() => useChat(chat, ''))
    for (let i = 0; i < 6; i++) await act(() => result.current.send('q' + i))
    const sent = (chat as ReturnType<typeof vi.fn>).mock.calls.at(-1)![0] as { content: string }[]
    expect(sent.reduce((n, m) => n + [...m.content].length, 0)).toBeLessThanOrEqual(CHAT_MAX_CHARS)
    expect(sent.at(-1)).toEqual({ role: 'user', content: 'q5' })
    expect(sent[0]).toMatchObject({ role: 'user' })
  })

  it('on failure keeps the user message, drops the empty reply and exposes the server message', async () => {
    const chat: Chat = async () => { throw new ApiError(429, 'ใช้เต็มโควตาแล้ว') }
    const { result } = renderHook(() => useChat(chat, ''))
    await act(() => result.current.send('hi'))
    expect(result.current.messages).toEqual([{ role: 'user', content: 'hi' }])
    expect(result.current.status).toBe('error')
    expect(result.current.error).toBe('ใช้เต็มโควตาแล้ว')
  })

  it('retry resends the last question without duplicating it', async () => {
    const chat = vi.fn<Chat>()
      .mockRejectedValueOnce(new Error('network'))
      .mockImplementationOnce(async (_m, _c, onChunk) => { onChunk('ได้แล้ว') })
    const { result } = renderHook(() => useChat(chat, ''))
    await act(() => result.current.send('hi'))
    expect(result.current.status).toBe('error')
    await act(() => result.current.retry())
    expect(result.current.messages).toEqual([{ role: 'user', content: 'hi' }, { role: 'assistant', content: 'ได้แล้ว' }])
    expect(result.current.error).toBeNull()
  })

  it('stop aborts the request and keeps the partial text', async () => {
    let signal!: AbortSignal
    const chat: Chat = (_m, _c, onChunk, s) => new Promise((_, rej) => {
      signal = s!; onChunk('ครึ่งเดียว'); s!.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError')))
    })
    const { result } = renderHook(() => useChat(chat, ''))
    act(() => { void result.current.send('hi') })
    await waitFor(() => expect(result.current.status).toBe('streaming'))
    act(() => result.current.stop())
    await waitFor(() => expect(result.current.status).toBe('idle'))
    expect(signal.aborted).toBe(true)
    expect(result.current.messages.at(-1)).toEqual({ role: 'assistant', content: 'ครึ่งเดียว' })
    expect(result.current.error).toBeNull()
  })

  it('reset clears everything', async () => {
    const { result } = renderHook(() => useChat(replying('x'), ''))
    await act(() => result.current.send('hi'))
    act(() => result.current.reset())
    expect(result.current.messages).toEqual([])
    expect(result.current.status).toBe('idle')
  })

  it('never writes to web storage (chats are not remembered)', async () => {
    const set = vi.spyOn(Storage.prototype, 'setItem')
    const { result } = renderHook(() => useChat(replying('x'), ''))
    await act(() => result.current.send('hi'))
    expect(set).not.toHaveBeenCalled()
  })
})
