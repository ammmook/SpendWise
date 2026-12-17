import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, makeRealApi } from './realApi'

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn(async (_url: string, _init?: RequestInit) =>
    new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }))
  vi.stubGlobal('fetch', fn)
  return fn
}

describe('makeRealApi', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sends the bearer token and joins the base url without a double slash', async () => {
    const fetchFn = mockFetch(200, { items: [] })
    const api = makeRealApi('http://api.test/', async () => 'tok123')

    await api.categories()

    const [url, init] = fetchFn.mock.calls[0]
    expect(url).toBe('http://api.test/api/v1/categories')
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer tok123')
  })

  it('omits the Authorization header when there is no session', async () => {
    const fetchFn = mockFetch(200, { items: [] })
    const api = makeRealApi('', async () => null)

    await api.categories()

    expect((fetchFn.mock.calls[0][1]?.headers as Record<string, string>).Authorization).toBeUndefined()
  })

  it('builds the transactions query string, dropping empty filters', async () => {
    const fetchFn = mockFetch(200, { items: [] })
    const api = makeRealApi('', async () => 't')

    await api.transactions({ month: '2026-12', kind: '', q: 'ข้าว' })

    expect(fetchFn.mock.calls[0][0]).toBe('/api/v1/transactions?month=2026-12&q=%E0%B8%82%E0%B9%89%E0%B8%B2%E0%B8%A7')
  })

  it('sends clearBudget instead of a null budget', async () => {
    const fetchFn = mockFetch(200, {})
    const api = makeRealApi('', async () => 't')

    await api.updateMe({ monthlyBudget: null })

    expect(JSON.parse(fetchFn.mock.calls[0][1]?.body as string)).toEqual({ clearBudget: true })
  })

  it('lists, creates, renames and deletes accounts on /accounts', async () => {
    const fetchFn = mockFetch(200, { items: [] })
    const api = makeRealApi('', async () => 't')

    await api.accounts()
    await api.createAccount({ name: 'ออม', tone: 'pink' })
    await api.updateAccount('a1', { name: 'ใหม่' })
    mockFetch(204, undefined)
    await api.deleteAccount('a1')

    expect(fetchFn.mock.calls[0][0]).toBe('/api/v1/accounts')
    expect(fetchFn.mock.calls[1][1]?.method).toBe('POST')
    expect(JSON.parse(fetchFn.mock.calls[1][1]?.body as string)).toEqual({ name: 'ออม', tone: 'pink' })
    expect(fetchFn.mock.calls[2][0]).toBe('/api/v1/accounts/a1')
    expect(fetchFn.mock.calls[2][1]?.method).toBe('PATCH')
  })

  it('sends accountId with a new transaction', async () => {
    const fetchFn = mockFetch(200, {})
    const api = makeRealApi('', async () => 't')

    await api.createTx({ categoryId: 'c', kind: 'expense', amount: 5, title: '', date: '2026-12-10', accountId: 'a1' })

    expect(JSON.parse(fetchFn.mock.calls[0][1]?.body as string).accountId).toBe('a1')
  })

  it('PATCHes the salary to /me', async () => {
    const fetchFn = mockFetch(200, {})
    const api = makeRealApi('', async () => 't')

    await api.updateMe({ salary: 30000 })

    expect(fetchFn.mock.calls[0][1]?.method).toBe('PATCH')
    expect(JSON.parse(fetchFn.mock.calls[0][1]?.body as string)).toEqual({ salary: 30000 })
  })

  it('throws ApiError with the server message on failure', async () => {
    mockFetch(400, { error: 'invalid', message: 'ข้อมูลไม่ครบหรือไม่ถูกต้อง' })
    const api = makeRealApi('', async () => 't')

    const err = await api.createTx({ categoryId: 'c', kind: 'expense', amount: 0, title: '', date: '2026-12-01' }).catch((e) => e)

    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(400)
    expect(err.message).toBe('ข้อมูลไม่ครบหรือไม่ถูกต้อง')
  })

  it('falls back to a generic message when the error body is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('oops', { status: 502 })))
    const api = makeRealApi('', async () => 't')

    await expect(api.me()).rejects.toThrow('มีบางอย่างผิดพลาด')
  })

  it('resolves deleteTx on 204 without parsing a body', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })))
    const api = makeRealApi('', async () => 't')

    await expect(api.deleteTx('x')).resolves.toBeUndefined()
  })
  describe('chat', () => {
    const stream = (chunks: string[]) => new Response(new ReadableStream({
      start(c) { const e = new TextEncoder(); chunks.forEach((t) => c.enqueue(e.encode(t))); c.close() },
    }), { status: 200 })

    it('POSTs messages + context and passes each streamed chunk to onChunk', async () => {
      const fetchFn = vi.fn(async (_u: string, _i?: RequestInit) => stream(['สวัส', 'ดี']))
      vi.stubGlobal('fetch', fetchFn)
      const api = makeRealApi('http://api.test', async () => 'tok')
      const got: string[] = []
      await api.chat!([{ role: 'user', content: 'hi' }], 'CTX', (t) => got.push(t))
      const [url, init] = fetchFn.mock.calls[0]
      expect(url).toBe('http://api.test/api/v1/chat')
      expect(init?.method).toBe('POST')
      expect(JSON.parse(init?.body as string)).toEqual({ messages: [{ role: 'user', content: 'hi' }], context: 'CTX' })
      expect(got.join('')).toBe('สวัสดี')
    })

    it('throws an ApiError carrying the server message (e.g. 429 quota)', async () => {
      mockFetch(429, { message: 'ใช้เต็มโควตาแล้ว' })
      const api = makeRealApi('', async () => 't')
      await expect(api.chat!([], '', () => {})).rejects.toMatchObject({ status: 429, message: 'ใช้เต็มโควตาแล้ว' })
    })
  })
})
