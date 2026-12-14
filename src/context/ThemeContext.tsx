import React, { createContext, useContext, useEffect, useState } from 'react'
import {
  THEME_STORAGE_KEY,
  ThemeConfig,
  ThemeId,
  ThemePreference,
  getSavedThemePreference,
  getThemeConfig,
  resolveThemeId
} from '../themes'

interface ThemeContextValue {
  themePref: ThemePreference
  activeThemeId: ThemeId
  activeTheme: ThemeConfig
  systemDark: boolean
  setThemePref: (pref: ThemePreference) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themePref, setThemePref] = useState<ThemePreference>(getSavedThemePreference)
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  )

  const activeThemeId = resolveThemeId(themePref, systemDark)
  const activeTheme = getThemeConfig(activeThemeId)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = activeThemeId
    document.documentElement.style.colorScheme = activeTheme.mode
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) metaTheme.setAttribute('content', activeTheme.metaThemeColor)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themePref)
    } catch {
      // Ignore storage write issues
    }
  }, [activeThemeId, activeTheme.mode, activeTheme.metaThemeColor, themePref])

  return (
    <ThemeContext.Provider
      value={{
        themePref,
        activeThemeId,
        activeTheme,
        systemDark,
        setThemePref,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}
