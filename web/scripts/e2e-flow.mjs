// End-to-end smoke test against the real Supabase + Go API.
// Run from web/:  node --env-file=.env.local scripts/e2e-flow.mjs
// Creates a throwaway account (e2e+<time>@example.com) and walks every endpoint.
import { createClient } from '@supabase/supabase-js'

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key, VITE_API_URL: api } = process.env
const sb = createClient(url, key, { auth: { persistSession: false } })
let fails = 0
const ok = (cond, msg, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}${cond ? '' : '  ' + extra}`); if (!cond) fails++ }

const email = `e2e+${Date.now()}@example.com`, password = 'Test1234!'
const su = await sb.auth.signUp({ email, password, options: { data: { display_name: 'ทดสอบ' } } })
ok(!su.error, 'signUp', su.error?.message)
ok(!!su.data.session, 'signUp returns session (confirm email off)')
const dup = await sb.auth.signUp({ email, password })
ok(!!dup.error || dup.data.user?.identities?.length === 0, 'duplicate signUp is rejected', JSON.stringify(dup.error ?? dup.data.user?.identities))
const bad = await sb.auth.signInWithPassword({ email, password: 'wrongpass' })
ok(bad.error?.message.toLowerCase().includes('invalid login'), 'wrong password -> invalid login', bad.error?.message)
const si = await sb.auth.signInWithPassword({ email, password })
ok(!si.error && si.data.session, 'signIn', si.error?.message)
const token = si.data.session?.access_token

async function call(path, init = {}) {
  const res = await fetch(api.replace(/\/$/, '') + '/api/v1' + path, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...init.headers } })
  const ct = res.headers.get('content-type') ?? ''
  return { status: res.status, body: ct.includes('json') ? await res.json() : await res.arrayBuffer() }
}
const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), month = today.slice(0, 7)

ok((await fetch(api + '/api/v1/me')).status === 401, 'no token -> 401')
let r = await call('/me'); ok(r.status === 200, 'GET /me', JSON.stringify(r.body)); console.log('      me:', JSON.stringify(r.body))
r = await call('/me', { method: 'PATCH', body: JSON.stringify({ displayName: 'มุก', monthlyBudget: 15000, dailyReminder: true }) })
ok(r.status === 200 && r.body.displayName === 'มุก' && r.body.monthlyBudget === 15000, 'PATCH /me', JSON.stringify(r.body))
r = await call('/me', { method: 'PATCH', body: JSON.stringify({ clearBudget: true }) })
ok(r.status === 200 && r.body.monthlyBudget == null, 'PATCH /me clearBudget', JSON.stringify(r.body))
r = await call('/categories'); ok(r.status === 200 && r.body.items.length > 0, 'GET /categories', JSON.stringify(r.body))
const cats = r.body.items ?? []
const exp = cats.find((c) => c.kind === 'expense'), inc = cats.find((c) => c.kind === 'income')
r = await call('/transactions', { method: 'POST', body: JSON.stringify({ categoryId: exp?.id, kind: 'expense', amount: 120.5, title: 'ข้าวมันไก่', date: today }) })
ok(r.status === 201 && r.body.amount === 120.5, 'POST expense', JSON.stringify(r.body)); const txId = r.body.id
r = await call('/transactions', { method: 'POST', body: JSON.stringify({ categoryId: inc?.id, kind: 'income', amount: 30000, taxWithheld: 1500, title: 'เงินเดือน', date: today }) })
ok(r.status === 201, 'POST income', JSON.stringify(r.body))
r = await call('/transactions', { method: 'POST', body: JSON.stringify({ categoryId: inc?.id, kind: 'expense', amount: 10, date: today }) })
ok(r.status === 400, 'POST kind/category mismatch -> 400', JSON.stringify(r.body))
r = await call('/transactions', { method: 'POST', body: JSON.stringify({ categoryId: exp?.id, kind: 'expense', amount: 0, date: today }) })
ok(r.status === 400, 'POST amount 0 -> 400', JSON.stringify(r.body))
r = await call('/transactions', { method: 'POST', body: '{bad' }); ok(r.status === 400, 'POST malformed json -> 400')
r = await call(`/transactions/${txId}`, { method: 'PATCH', body: JSON.stringify({ categoryId: exp?.id, kind: 'expense', amount: 99, title: 'แก้แล้ว', date: today }) })
ok(r.status === 200 && r.body.amount === 99 && r.body.title === 'แก้แล้ว', 'PATCH tx', JSON.stringify(r.body))
r = await call(`/transactions?month=${month}`); ok(r.status === 200 && r.body.items.length === 2, 'GET transactions month', JSON.stringify(r.body))
r = await call(`/transactions?month=${month}&kind=income`); ok(r.body.items?.length === 1, 'filter kind=income')
r = await call(`/transactions?month=${month}&q=${encodeURIComponent('แก้')}`); ok(r.body.items?.length === 1, 'search q')
r = await call(`/transactions?month=${month}&q=%25`); ok(r.body.items?.length === 0, 'search "%" escaped', JSON.stringify(r.body))
r = await call(`/transactions?month=bad`); ok(r.status === 400, 'bad month -> 400')
r = await call(`/days/${today}`); ok(r.status === 200, 'GET /days/today', JSON.stringify(r.body)); console.log('      day:', JSON.stringify(r.body).slice(0, 300))
r = await call(`/summary?month=${month}`); ok(r.status === 200, 'GET /summary', JSON.stringify(r.body)); console.log('      summary:', JSON.stringify(r.body).slice(0, 300))
r = await call(`/export?month=${month}`); ok(r.status === 200 && r.body.byteLength > 1000, 'GET /export xlsx')
r = await call(`/transactions/${txId}`, { method: 'DELETE' }); ok(r.status === 204, 'DELETE tx')
r = await call(`/transactions/${txId}`, { method: 'DELETE' }); ok(r.status === 404, 'DELETE again -> 404')
r = await call(`/transactions/not-a-uuid`, { method: 'DELETE' }); ok(r.status === 404, 'DELETE bad id -> 404', `${r.status} ${JSON.stringify(r.body)}`)
r = await call('/me'); ok(r.status === 200 && r.body.stats?.transactionsThisMonth === 1, 'me stats after delete', JSON.stringify(r.body))
await sb.auth.signOut()
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0)
