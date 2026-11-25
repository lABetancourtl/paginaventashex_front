import { createContext, useContext, useEffect, useState } from 'react'

export type AdminTheme = 'light' | 'dark'

const THEME_KEY = 'admin-theme'

// Lo que el admin eligió la última vez; si nunca eligió, lo que usa su sistema
export function readAdminTheme(): AdminTheme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Sin almacenamiento: se usa el del sistema
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function saveAdminTheme(theme: AdminTheme) {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Sin almacenamiento: solo dura esta sesión
  }
}

// Pone el tema en <html> mientras el panel esté abierto. Va en <html> (y no en el layout)
// para que también lo tomen los menús y diálogos que se pintan fuera, con portales.
export function useApplyAdminTheme(theme: AdminTheme) {
  useEffect(() => {
    const html = document.documentElement
    html.dataset.adminTheme = theme
    return () => {
      delete html.dataset.adminTheme
    }
  }, [theme])
}

interface AdminThemeContextValue {
  theme: AdminTheme
  toggleTheme: () => void
}

export const AdminThemeContext = createContext<AdminThemeContextValue>({
  theme: 'light',
  toggleTheme: () => {},
})

export function useAdminTheme() {
  return useContext(AdminThemeContext)
}

// Estado del tema con su guardado; el cambio se anima suave unos instantes
export function useAdminThemeState(): AdminThemeContextValue {
  const [theme, setTheme] = useState<AdminTheme>(readAdminTheme)

  const toggleTheme = () => {
    const html = document.documentElement
    html.setAttribute('data-admin-theme-switching', '')
    window.setTimeout(() => html.removeAttribute('data-admin-theme-switching'), 250)

    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark'
      saveAdminTheme(next)
      return next
    })
  }

  return { theme, toggleTheme }
}
