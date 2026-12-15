import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { AuthUser, LoginPayload, RegisterPayload } from '../api/client'
import { useTheme } from './ThemeContext'
import { ThemePreference } from '../themes'

const DEMO_SESSION_KEY = 'mindcare_demo_user'
const VALID_THEME_PREFS = new Set<ThemePreference>([
  'ember', 'lavender', 'midnight', 'rose', 'soft', 'system',
])

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  authNotice: string | null
  setAuthNotice: (msg: string | null) => void
  updateUser: (next: AuthUser) => void
  login: (payload: LoginPayload) => Promise<AuthUser>
  register: (payload: RegisterPayload) => Promise<AuthUser>
  logout: () => Promise<void>
  refreshUser: () => Promise<AuthUser | null>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readDemoUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(DEMO_SESSION_KEY)
    return raw ? JSON.parse(raw) as AuthUser : null
  } catch {
    return null
  }
}

function makeDemoUser(email: string, displayName?: string): AuthUser {
  const safeEmail = email.trim() || 'guest@mindcare.demo'
  const inferredName = displayName?.trim() || safeEmail.split('@')[0] || 'Guest'
  return {
    id: `demo-${Date.now()}`,
    email: safeEmail,
    display_name: inferredName,
    is_minor: false,
    theme_preference: 'ember',
    onboarding_completed: true,
    wellbeing_goals: [],
    preferred_check_in_focus: null,
    ai_boundary_acknowledged: true,
    privacy_analytics_consent: false,
    counsellor_share_consent: false,
    created_at: new Date().toISOString(),
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setThemePref } = useTheme()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [authNotice, setAuthNotice] = useState<string | null>(null)

  const syncUserTheme = useCallback((me: AuthUser) => {
    if (me.theme_preference && VALID_THEME_PREFS.has(me.theme_preference as ThemePreference)) {
      setThemePref(me.theme_preference as ThemePreference)
    }
  }, [setThemePref])

  const saveUser = useCallback((next: AuthUser | null) => {
    setUser(next)
    try {
      if (next) localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(next))
      else localStorage.removeItem(DEMO_SESSION_KEY)
    } catch {
      // Demo still works for the current browser session if storage is unavailable.
    }
  }, [])

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    const saved = readDemoUser()
    setUser(saved)
    if (saved) syncUserTheme(saved)
    return saved
  }, [syncUserTheme])

  useEffect(() => {
    const saved = readDemoUser()
    setUser(saved)
    if (saved) syncUserTheme(saved)
    setLoading(false)
  }, [syncUserTheme])

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    if (!payload.email.trim() || !payload.password) {
      throw new Error('Please enter a username and password.')
    }
    const me = makeDemoUser(payload.email)
    saveUser(me)
    syncUserTheme(me)
    setAuthNotice(null)
    return me
  }, [saveUser, syncUserTheme])

  const register = useCallback(async (payload: RegisterPayload): Promise<AuthUser> => {
    if (!payload.display_name.trim() || !payload.email.trim() || !payload.password) {
      throw new Error('Please complete the required fields.')
    }
    const me = makeDemoUser(payload.email, payload.display_name)
    saveUser(me)
    syncUserTheme(me)
    setAuthNotice(null)
    return me
  }, [saveUser, syncUserTheme])

  const logout = useCallback(async (): Promise<void> => {
    saveUser(null)
  }, [saveUser])

  const updateUser = useCallback((next: AuthUser) => {
    saveUser(next)
  }, [saveUser])

  return (
    <AuthContext.Provider value={{
      user, loading, authNotice, setAuthNotice, updateUser,
      login, register, logout, refreshUser,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
