import { useId } from 'react'
import { m } from 'motion/react'
import type { LucideIcon } from 'lucide-react'

export interface AdminTab<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
  count?: number // Se muestra como pastilla al lado del texto
}

interface AdminTabsProps<T extends string> {
  label: string // Nombre del grupo para lectores de pantalla
  tabs: AdminTab<T>[]
  value: T
  onChange: (value: T) => void
}

// Selector segmentado (ej: Todos · Activos · Inactivos)
function AdminTabs<T extends string>({ label, tabs, value, onChange }: AdminTabsProps<T>) {
  // Id propio: si hay dos grupos de pestañas en la página, cada fondo se mueve solo en el suyo
  const indicatorId = useId()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg border border-admin-line bg-admin-surface p-0.5 [scrollbar-width:none]"
    >
      {tabs.map(({ value: tabValue, label: tabLabel, icon: Icon, count }) => {
        const isActive = tabValue === value
        return (
          <button
            key={tabValue}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onChange(tabValue)}
            className={`relative isolate inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
              isActive ? 'text-admin-accent' : 'text-admin-muted hover:bg-admin-bg hover:text-admin-text'
            }`}
          >
            {/* Fondo de la pestaña activa: al cambiar, se desliza hasta la nueva */}
            {isActive && (
              <m.span
                layoutId={indicatorId}
                aria-hidden="true"
                className="absolute inset-0 -z-10 rounded-md bg-admin-accent/10 ring-1 ring-admin-accent/25"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            {Icon && <Icon size={14} strokeWidth={1.75} aria-hidden="true" />}
            {tabLabel}
            {count !== undefined && (
              <span
                className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold tabular-nums ${
                  isActive ? 'bg-admin-accent/15 text-admin-accent' : 'bg-admin-bg text-admin-muted'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export default AdminTabs
