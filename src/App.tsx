import React, { useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'

import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { SettingsModal } from './components/SettingsModal'
import { WelcomePage } from './pages/WelcomePage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { DashboardPage } from './pages/DashboardPage'

function AuthLoadingScreen() {
  return (
    <div className="auth-loading-screen" role="status" aria-live="polite">
      <div className="brand">
        <span className="brand-symbol">m</span>
        <span>
          mindcare<small>PREPARING YOUR SPACE</small>
        </span>
      </div>
    </div>
  )
}

function ProtectedRoute({
  children,
  requireOnboarding = true,
}: {
  children: React.ReactElement
  requireOnboarding?: boolean
}) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <AuthLoadingScreen />
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  if (requireOnboarding && !user.onboarding_completed) {
    return <Navigate to="/onboarding" replace />
  }
  return children
}

function OnboardingGuard({ children }: { children: React.ReactElement }) {
  const { user, loading } = useAuth()
  if (loading) return <AuthLoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (user.onboarding_completed) return <Navigate to="/dashboard" replace />
  return children
}

function PublicOnlyRoute({ children }: { children: React.ReactElement }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname

  if (loading) {
    return <AuthLoadingScreen />
  }
  if (user) {
    if (!user.onboarding_completed) {
      return <Navigate to="/onboarding" replace />
    }
    return <Navigate to={from && from !== '/login' && from !== '/register' ? from : '/dashboard'} replace />
  }
  return children
}

function RootLanding({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { user, loading } = useAuth()
  if (loading) {
    return <AuthLoadingScreen />
  }
  if (user) {
    return <Navigate to={user.onboarding_completed ? '/dashboard' : '/onboarding'} replace />
  }
  return <WelcomePage onOpenSettings={onOpenSettings} />
}

export function AppRoutes({ initialTab }: { initialTab?: string }) {
  const { user } = useAuth()
  const [showSettings, setShowSettings] = useState(false)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | null>(null)

  const notify = (msg: string) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    setToast(msg)
    toastTimer.current = window.setTimeout(() => setToast(''), 2600)
  }

  return (
    <div className="app-shell">
      <Routes>
        <Route path="/" element={<RootLanding onOpenSettings={() => setShowSettings(true)} />} />
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage onOpenSettings={() => setShowSettings(true)} />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <RegisterPage onOpenSettings={() => setShowSettings(true)} />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <PublicOnlyRoute>
              <ForgotPasswordPage onOpenSettings={() => setShowSettings(true)} />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/onboarding"
          element={
            <OnboardingGuard>
              <OnboardingPage onOpenSettings={() => setShowSettings(true)} />
            </OnboardingGuard>
          }
        />
        <Route
          path="/dashboard/*"
          element={
            <ProtectedRoute>
              <DashboardPage
                onOpenSettings={() => setShowSettings(true)}
                toast={toast}
                notify={notify}
                initialTab={initialTab}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="*"
          element={
            <Navigate
              to={user ? (user.onboarding_completed ? '/dashboard' : '/onboarding') : '/'}
              replace
            />
          }
        />
      </Routes>

      <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} onNotify={notify} />
    </div>
  )
}

export function AppShellProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  )
}
