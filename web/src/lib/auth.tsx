import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { demoApi, demoUsers } from './demoApi'
import { makeRealApi } from './realApi'
import type { Api } from './types'

const env = import.meta.env
export const isDemo = !(env.VITE_API_URL && env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY)
const supabase: SupabaseClient | null = isDemo ? null : createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
const DEMO_SESSION = 'mukky.demo.session'

interface AuthCtx {
  ready: boolean
  signedIn: boolean
  api: Api
  signIn(email: string, password: string): Promise<void>
  signUp(name: string, email: string, password: string): Promise<void>
  signOut(): Promise<void>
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
    api: supabase ? makeRealApi(env.VITE_API_URL, async () => (await supabase.auth.getSession()).data.session?.access_token ?? null) : demoApi,
    async signIn(email, password) {
      if (!supabase) {
        if (!demoUsers.check(email, password)) throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง')
        localStorage.setItem(DEMO_SESSION, email); setSignedIn(true); return
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง')
    },
    async signUp(name, email, password) {
      if (!supabase) { demoUsers.add(email, password); localStorage.setItem(DEMO_SESSION, email); setSignedIn(true); return }
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: name } } })
      if (error) throw new Error(error.message.includes('registered') ? 'อีเมลนี้สมัครไว้แล้ว' : 'สมัครไม่สำเร็จ ลองใหม่อีกครั้งนะ')
      if (!data.session) throw new Error('สมัครแล้ว! เช็กอีเมลเพื่อยืนยันก่อนเข้าสู่ระบบนะ')
    },
    async signOut() {
      if (supabase) await supabase.auth.signOut()
      else { localStorage.removeItem(DEMO_SESSION) }
      setSignedIn(false)
    },
  }), [ready, signedIn])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
