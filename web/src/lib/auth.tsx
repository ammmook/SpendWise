import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { demoApi, demoUsers } from './demoApi'
import { makeRealApi } from './realApi'
import type { Api } from './types'

const env = import.meta.env
export const isDemo = !(env.VITE_API_URL && env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY)
const supabase: SupabaseClient | null = isDemo ? null : createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
const DEMO_SESSION = 'mukky.demo.session'
// In dev, when opened through a tunnel (not localhost) call the API on the same origin; Vite proxies /api to the Go server.
const apiBase = import.meta.env.DEV && !['localhost', '127.0.0.1'].includes(location.hostname) ? '' : env.VITE_API_URL

interface AuthCtx {
  ready: boolean
  signedIn: boolean
  api: Api
  signIn(email: string, password: string): Promise<void>
  /** Creates the account WITHOUT signing in. needsConfirm = user must confirm via email first. */
  signUp(name: string, email: string, password: string): Promise<{ needsConfirm: boolean }>
  signOut(): Promise<void>
  changePassword(currentPassword: string, newPassword: string): Promise<void>
}
const Ctx = createContext<AuthCtx | null>(null)
export const useAuth = () => { const c = useContext(Ctx); if (!c) throw new Error('AuthProvider missing'); return c }

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(isDemo)
  const [signedIn, setSignedIn] = useState(isDemo && !!localStorage.getItem(DEMO_SESSION))

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => { setSignedIn(!!data.session); setReady(true) })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSignedIn(!!s))
    return () => data.subscription.unsubscribe()
  }, [])

  const value = useMemo<AuthCtx>(() => ({
    ready, signedIn,
    api: supabase ? makeRealApi(apiBase, async () => (await supabase.auth.getSession()).data.session?.access_token ?? null) : demoApi,
    async signIn(email, password) {
      if (!supabase) {
        if (!demoUsers.check(email, password)) throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง')
        localStorage.setItem(DEMO_SESSION, email); setSignedIn(true); return
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (!error) return
      const m = error.message.toLowerCase()
      if (m.includes('not confirmed')) throw new Error('ยังไม่ได้ยืนยันอีเมล เช็กกล่องจดหมายแล้วกดลิงก์ยืนยันก่อนนะ')
      if (m.includes('invalid login')) throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง')
      if (error.status === 429) throw new Error('ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่นะ')
      throw new Error('เข้าสู่ระบบไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองใหม่นะ')
    },
    async signUp(name, email, password) {
      if (!supabase) {
        if (demoUsers.exists(email)) throw new Error('อีเมลนี้สมัครไว้แล้ว')
        demoUsers.add(email, password); return { needsConfirm: false }
      }
      // throwaway client: signing up must not start a session in the app (user goes to the login page next)
      const tmp = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
      const { data, error } = await tmp.auth.signUp({ email, password, options: { data: { display_name: name } } })
      if (error) {
        if (error.message.toLowerCase().includes('registered')) throw new Error('อีเมลนี้สมัครไว้แล้ว')
        if (error.status === 429) throw new Error('สมัครบ่อยเกินไป รอสักครู่แล้วลองใหม่นะ')
        throw new Error('สมัครไม่สำเร็จ ลองใหม่อีกครั้งนะ')
      }
      if (data.user && data.user.identities?.length === 0) throw new Error('อีเมลนี้สมัครไว้แล้ว') // Supabase's duplicate signal when confirmation is on
      return { needsConfirm: !data.session }
    },
    async changePassword(currentPassword, newPassword) {
      if (newPassword.length < 6) throw new Error('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร')
      const wrongCurrent = () => new Error('รหัสผ่านปัจจุบันไม่ถูกต้อง')
      if (!supabase) {
        const email = localStorage.getItem(DEMO_SESSION)
        if (!email || !demoUsers.check(email, currentPassword)) throw wrongCurrent()
        demoUsers.add(email, newPassword)
        return
      }
      // re-verify the current password so a borrowed/stolen session can't take over the account
      const email = (await supabase.auth.getUser()).data.user?.email
      if (!email) throw new Error('กรุณาเข้าสู่ระบบอีกครั้ง')
      const check = await supabase.auth.signInWithPassword({ email, password: currentPassword })
      if (check.error) {
        if (check.error.status === 429) throw new Error('ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่นะ')
        throw wrongCurrent()
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (!error) return
      if (error.message.toLowerCase().includes('different from the old')) throw new Error('รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม')
      if (error.status === 429) throw new Error('ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่นะ')
      throw new Error('เปลี่ยนรหัสผ่านไม่สำเร็จ ลองใหม่อีกครั้งนะ')
    },
    async signOut() {
      if (supabase) await supabase.auth.signOut()
      else { localStorage.removeItem(DEMO_SESSION) }
      setSignedIn(false)
    },
  }), [ready, signedIn])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
