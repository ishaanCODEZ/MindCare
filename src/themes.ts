export type ThemeId = 'ember' | 'lavender' | 'midnight' | 'rose' | 'soft'
export type ThemePreference = ThemeId | 'system'

export interface ThemeChartTokens {
  stroke: string
  gradientStart: string
  grid: string
  axis: string
  tooltipBg: string
  tooltipBorder: string
  tooltipText: string
}

export interface ThemeConfig {
  id: ThemeId
  name: string
  description: string
  mode: 'dark' | 'light'
  metaThemeColor: string
  swatches: {
    bg: string
    panel: string
    accent: string
    secondary: string
  }
  chart: ThemeChartTokens
}

export const THEME_STORAGE_KEY = 'mc-theme'

export const THEMES: ThemeConfig[] = [
  {
    id: 'ember',
    name: 'Ember',
    description: 'Orange, espresso & ivory',
    mode: 'dark',
    metaThemeColor: '#17110e',
    swatches: {
      bg: '#17110e',
      panel: '#211914',
      accent: '#d96532',
      secondary: '#f2e9df'
    },
    chart: {
      stroke: '#d96532',
      gradientStart: '#e47a49',
      grid: 'rgba(255, 244, 235, 0.12)',
      axis: '#96877c',
      tooltipBg: '#211914',
      tooltipBorder: 'rgba(255, 244, 235, 0.16)',
      tooltipText: '#f8eee6'
    }
  },
  {
    id: 'lavender',
    name: 'Lavender Dusk',
    description: 'Violet, lavender & charcoal',
    mode: 'dark',
    metaThemeColor: '#16151d',
    swatches: {
      bg: '#16151d',
      panel: '#23202e',
      accent: '#8a63d2',
      secondary: '#ede8f8'
    },
    chart: {
      stroke: '#9f7aea',
      gradientStart: '#b794f4',
      grid: 'rgba(237, 232, 248, 0.12)',
      axis: '#aba4bf',
      tooltipBg: '#23202e',
      tooltipBorder: 'rgba(237, 232, 248, 0.18)',
      tooltipText: '#f2eefb'
    }
  },
  {
    id: 'midnight',
    name: 'Midnight Blue',
    description: 'Navy, muted blue & cool grey',
    mode: 'dark',
    metaThemeColor: '#0f1623',
    swatches: {
      bg: '#0f1623',
      panel: '#182235',
      accent: '#4a7ec7',
      secondary: '#e7eff8'
    },
    chart: {
      stroke: '#6495db',
      gradientStart: '#7aa9e8',
      grid: 'rgba(231, 239, 248, 0.12)',
      axis: '#9aa9bf',
      tooltipBg: '#182235',
      tooltipBorder: 'rgba(231, 239, 248, 0.18)',
      tooltipText: '#edf2f9'
    }
  },
  {
    id: 'rose',
    name: 'Rose Therapy',
    description: 'Dusty rose, blush & cocoa',
    mode: 'dark',
    metaThemeColor: '#1b1214',
    swatches: {
      bg: '#1b1214',
      panel: '#291c1f',
      accent: '#b85c6e',
      secondary: '#f8eaed'
    },
    chart: {
      stroke: '#d6788a',
      gradientStart: '#e28b9c',
      grid: 'rgba(248, 234, 237, 0.12)',
      axis: '#bfa3a9',
      tooltipBg: '#291c1f',
      tooltipBorder: 'rgba(248, 234, 237, 0.18)',
      tooltipText: '#f9ecef'
    }
  },
  {
    id: 'soft',
    name: 'Soft Paper',
    description: 'Warm cream, terracotta & dark brown',
    mode: 'light',
    metaThemeColor: '#f6efe6',
    swatches: {
      bg: '#f6efe6',
      panel: '#fbf7f1',
      accent: '#b84e27',
      secondary: '#2b1e18'
    },
    chart: {
      stroke: '#b84e27',
      gradientStart: '#d46b42',
      grid: 'rgba(43, 30, 24, 0.12)',
      axis: '#6b574c',
      tooltipBg: '#fffdf9',
      tooltipBorder: 'rgba(43, 30, 24, 0.16)',
      tooltipText: '#2b1e18'
    }
  }
]

const VALID_THEME_IDS = new Set<string>(THEMES.map(t => t.id))

export function getSavedThemePreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'system' || (saved && VALID_THEME_IDS.has(saved))) {
      return saved as ThemePreference
    }
  } catch {
    // Ignore storage read issues
  }
  return 'ember'
}

export function resolveThemeId(pref: ThemePreference, systemPrefersDark: boolean): ThemeId {
  if (pref === 'system') {
    return systemPrefersDark ? 'ember' : 'soft'
  }
  return VALID_THEME_IDS.has(pref) ? pref : 'ember'
}

export function getThemeConfig(id: ThemeId): ThemeConfig {
  return THEMES.find(t => t.id === id) ?? THEMES[0]
}
