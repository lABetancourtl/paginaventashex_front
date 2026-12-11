import { m } from 'motion/react'

// Barra horizontal proporcional al máximo de la lista
function ViewsBar({ value, max, tone = 'accent' }: { value: number; max: number; tone?: 'accent' | 'danger' }) {
  const width = max > 0 ? Math.max((value / max) * 100, 2) : 0
  return (
    <div className="h-2 w-full rounded-full bg-admin-bg" aria-hidden="true">
      {/* Crece desde cero al aparecer y se ajusta si cambia el valor */}
      <m.div
        className={`h-2 rounded-full ${tone === 'danger' ? 'bg-admin-danger' : 'bg-admin-accent'}`}
        initial={{ width: 0 }}
        animate={{ width: `${width}%` }}
        transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
      />
    </div>
  )
}

export default ViewsBar
