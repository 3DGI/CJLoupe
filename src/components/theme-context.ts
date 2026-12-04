import { createContext, use } from 'react'

type Theme = 'light' | 'dark'
type ThemeMode = Theme | 'system'

type ThemeContextValue = {
  theme: Theme
  themeMode: ThemeMode
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function useTheme() {
  const context = use(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

export { ThemeContext, useTheme }
export type { Theme, ThemeMode, ThemeContextValue }
