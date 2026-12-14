import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  ApiRequestError,
  AuthUser,
  LoginPayload,
  RegisterPayload,
  fetchCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
} from '../api/client'
import { useTheme } from './ThemeContext'
import { ThemePreference } from '../themes'

const VALID_THEME_PREFS = new Set<ThemePreference>([
  'ember',
  'lavender',
  'midnight',
  'rose',
  'soft',
  'system',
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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setThemePref } = useTheme()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [authNotice, setAuthNotice] = useState<string | null>(null)

  const syncUserTheme = useCallback(
    (me: AuthUser) => {
      if (me.theme_preference && VALID_THEME_PREFS.has(me.theme_preference as ThemePreference)) {
        setThemePref(me.theme_preference as ThemePreference)
      }
    },
    [setThemePref]
  )

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const me = await fetchCurrentUser()
      setUser(me)
      syncUserTheme(me)
      return me
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        setUser(prev => {
          if (prev) {
            setAuthNotice('Your session has expired. Please sign in again.')
          }
          return null
        })
        return null
      }
      setUser(null)
      return null
    }
  }, [syncUserTheme])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const me = await fetchCurrentUser()
        if (active) {
          setUser(me)
          syncUserTheme(me)
        }
      } catch {
        if (active) setUser(null)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [syncUserTheme])

  const login = useCallback(
    async (payload: LoginPayload): Promise<AuthUser> => {
      const me = await loginAccount(payload)
      setUser(me)
      syncUserTheme(me)
      setAuthNotice(null)
      return me
    },
    [syncUserTheme]
  )

  const register = useCallback(
    async (payload: RegisterPayload): Promise<AuthUser> => {
      const me = await registerAccount(payload)
      setUser(me)
      syncUserTheme(me)
      setAuthNotice(null)
      return me
    },
    [syncUserTheme]
  )

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutAccount()
    } finally {
      setUser(null)
    }
  }, [])

  const updateUser = useCallback((next: AuthUser) => {
    setUser(next)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authNotice,
        setAuthNotice,
        updateUser,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
