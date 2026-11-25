import type { ReactNode } from 'react'

export type BadgeTone = 'success' | 'neutral' | 'warning' | 'danger' | 'info'

// Pastillas con borde, como en el diseño de referencia
const toneClasses: Record<BadgeTone, { badge: string; dot: string }> = {
  success: { badge: 'border-admin-green-line bg-admin-green-soft text-admin-green-ink', dot: 'bg-admin-green' },
  neutral: { badge: 'border-admin-line bg-admin-bg text-admin-muted', dot: 'bg-admin-muted/60' },
  warning: { badge: 'border-admin-warning-line bg-admin-warning-soft text-admin-warning-ink', dot: 'bg-admin-amber' },
  danger: { badge: 'border-admin-danger-line bg-admin-danger-soft text-admin-danger', dot: 'bg-admin-danger' },
  info: { badge: 'border-admin-accent-line bg-admin-accent-soft text-admin-accent', dot: 'bg-admin-accent' },
}

interface StatusBadgeProps {
  tone: BadgeTone
  children: ReactNode
}

function StatusBadge({ tone, children }: StatusBadgeProps) {
  const classes = toneClasses[tone]

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${classes.badge}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${classes.dot}`} />
      {children}
    </span>
  )
}

export default StatusBadge
