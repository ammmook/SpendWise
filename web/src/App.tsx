import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Shell } from './components/Shell'
import { ToastProvider } from './components/Toast'
import { AuthProvider, useAuth } from './lib/auth'
import { LoginPage, SignupPage } from './pages/AuthPages'
import DayPage from './pages/DayPage'
import MePage from './pages/MePage'
import SummaryPage from './pages/SummaryPage'
import TransactionsPage from './pages/TransactionsPage'

const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 20_000, retry: 1, refetchOnWindowFocus: false } } })

function Guard() {
  const { ready, signedIn } = useAuth(); const loc = useLocation()
  if (!ready) return null
  return signedIn ? <Outlet /> : <Navigate to="/login" replace state={{ from: loc }} />
}
function Guest() {
  const { ready, signedIn } = useAuth()
  if (!ready) return null
  return signedIn ? <Navigate to="/day" replace /> : <Outlet />
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={qc}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route element={<Guest />}><Route path="/login" element={<LoginPage />} /><Route path="/signup" element={<SignupPage />} /></Route>
              <Route element={<Guard />}>
                <Route element={<Shell />}>
                  <Route path="/day/:date?" element={<DayPage />} />
                  <Route path="/transactions" element={<TransactionsPage />} />
                  <Route path="/summary" element={<SummaryPage />} />
                  <Route path="/me" element={<MePage />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/day" replace />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </MotionConfig>
  )
}
