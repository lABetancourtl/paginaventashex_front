import { Moon, Sun } from 'lucide-react'
import { useAdminTheme } from '../theme/adminTheme'

interface AdminThemeToggleProps {
  className: string // Mismo estilo que las opciones del menú donde va
  labelClassName?: string
}

// Botón para cambiar entre modo claro y oscuro
function AdminThemeToggle({ className, labelClassName = '' }: AdminThemeToggleProps) {
  const { theme, toggleTheme } = useAdminTheme()
  const isDark = theme === 'dark'
  const label = isDark ? 'Modo claro' : 'Modo oscuro'
  const Icon = isDark ? Sun : Moon

  return (
    <button type="button" onClick={toggleTheme} aria-label={`Cambiar a ${label.toLowerCase()}`} title={label} className={className}>
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      <span className={labelClassName}>{label}</span>
    </button>
  )
}

export default AdminThemeToggle
