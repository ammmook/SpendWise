// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  // real (non-demo) mode: auth.tsx reads these at import time
  Object.assign(import.meta.env, { VITE_API_URL: 'http://api.test', VITE_SUPABASE_URL: 'http://sb.test', VITE_SUPABASE_ANON_KEY: 'anon' })
})
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '../components/Toast'
import { AuthProvider, useAuth } from '../lib/auth'
import { renderHook } from '@testing-library/react'
import { LoginPage, SignupPage } from './AuthPages'

// Supabase is the only thing we can't control: fake its auth client.
const auth = vi.hoisted(() => ({
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  getSession: vi.fn(async () => ({ data: { session: null } })),
  onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: () => {} } } })),
  signOut: vi.fn(),
  updateUser: vi.fn(),
  getUser: vi.fn(async () => ({ data: { user: { email: 'me@example.com' } } })),
}))
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth }) }))

async function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider><ToastProvider><Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/day" element={<p>DAY PAGE</p>} />
      </Routes></ToastProvider></AuthProvider>
    </MemoryRouter>,
  )
}

async function fillSignup(user: ReturnType<typeof userEvent.setup>, email = 'new@example.com') {
  await user.type(screen.getByPlaceholderText('เช่น มุกกี้'), 'มุก')
  await user.type(screen.getByPlaceholderText('you@example.com'), email)
  await user.type(screen.getByPlaceholderText('อย่างน้อย 6 ตัวอักษร'), 'Test1234!')
  await user.click(screen.getByRole('checkbox', { name: 'ยอมรับข้อกำหนด' }))
}

describe('Signup → Login flow', () => {
  beforeEach(() => { Object.values(auth).forEach((f) => f.mockClear()) })
  afterEach(() => cleanup())

  it('keeps the submit button disabled until terms are accepted', async () => {
    const user = userEvent.setup()
    await renderApp('/signup')

    await user.type(screen.getByPlaceholderText('เช่น มุกกี้'), 'มุก')
    await user.type(screen.getByPlaceholderText('you@example.com'), 'a@b.co')
    await user.type(screen.getByPlaceholderText('อย่างน้อย 6 ตัวอักษร'), 'Test1234!')

    expect(screen.getByRole('button', { name: 'สมัครเลย' })).toBeDisabled()
  })

  it('registers, lands on login with the email prefilled, then signs in to /day', async () => {
    auth.signUp.mockResolvedValue({ data: { user: { identities: [{}] }, session: { access_token: 'x' } }, error: null })
    auth.signInWithPassword.mockResolvedValue({ error: null })
    const user = userEvent.setup()
    await renderApp('/signup')

    await fillSignup(user)
    await user.click(screen.getByRole('button', { name: 'สมัครเลย' }))

    expect(await screen.findByText('สมัครสมาชิกสำเร็จ! เข้าสู่ระบบได้เลย')).toBeTruthy()
    expect(auth.signUp).toHaveBeenCalledWith({ email: 'new@example.com', password: 'Test1234!', options: { data: { display_name: 'มุก' } } })
    expect(await screen.findByRole('heading', { name: 'ยินดีต้อนรับกลับ' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText<HTMLInputElement>('you@example.com').value).toBe('new@example.com')
    await user.type(screen.getByPlaceholderText('อย่างน้อย 6 ตัวอักษร'), 'Test1234!')
    await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }))

    expect(await screen.findByText('DAY PAGE')).toBeTruthy()
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'new@example.com', password: 'Test1234!' })
  })

  it('shows a Thai error when the email is already registered', async () => {
    auth.signUp.mockResolvedValue({ data: { user: null, session: null }, error: { message: 'User already registered', status: 422 } })
    const user = userEvent.setup()
    await renderApp('/signup')

    await fillSignup(user, 'dup@example.com')
    await user.click(screen.getByRole('button', { name: 'สมัครเลย' }))

    expect((await screen.findByRole('alert')).textContent).toContain('อีเมลนี้สมัครไว้แล้ว')
  })

  it('shows "wrong email or password" on invalid credentials', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials', status: 400 } })
    const user = userEvent.setup()
    await renderApp('/login')

    await user.type(screen.getByPlaceholderText('you@example.com'), 'a@b.co')
    await user.type(screen.getByPlaceholderText('อย่างน้อย 6 ตัวอักษร'), 'bad')
    await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }))

    expect((await screen.findByRole('alert')).textContent).toContain('อีเมลหรือรหัสผ่านไม่ถูกต้อง')
  })

  it('shows the rate-limit message on 429', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Too many requests', status: 429 } })
    const user = userEvent.setup()
    await renderApp('/login')

    await user.type(screen.getByPlaceholderText('you@example.com'), 'a@b.co')
    await user.type(screen.getByPlaceholderText('อย่างน้อย 6 ตัวอักษร'), 'x')
    await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }))

    expect((await screen.findByRole('alert')).textContent).toContain('ลองหลายครั้งเกินไป')
  })
})

describe('useAuth().changePassword', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => <AuthProvider>{children}</AuthProvider>

  it('rejects passwords shorter than 6 characters without calling Supabase', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper })

    await expect(result.current.changePassword('Old1234!', '123')).rejects.toThrow('อย่างน้อย 6')
    expect(auth.updateUser).not.toHaveBeenCalled()
  })

  it('updates the password through Supabase', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null })
    auth.updateUser.mockResolvedValue({ error: null })
    const { result } = renderHook(() => useAuth(), { wrapper })

    await result.current.changePassword('Old1234!', 'NewPass99')

    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'me@example.com', password: 'Old1234!' })
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'NewPass99' })
  })

  it('refuses to change the password when the current password is wrong', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials', status: 400 } })
    const { result } = renderHook(() => useAuth(), { wrapper })

    await expect(result.current.changePassword('wrong', 'NewPass99')).rejects.toThrow('รหัสผ่านปัจจุบันไม่ถูกต้อง')
    expect(auth.updateUser).not.toHaveBeenCalled()
  })

  it('explains when the new password equals the old one', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null })
    auth.updateUser.mockResolvedValue({ error: { message: 'New password should be different from the old password.', status: 422 } })
    const { result } = renderHook(() => useAuth(), { wrapper })

    await expect(result.current.changePassword('Same1234', 'Same1234')).rejects.toThrow('ต้องไม่ซ้ำกับรหัสเดิม')
  })
})
