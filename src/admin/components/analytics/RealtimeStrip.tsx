import { useRealtime } from '../../../features/analytics/hooks/useAnalytics'

const numberFormatter = new Intl.NumberFormat('es-CO')

// Franja "en vivo": personas en la tienda ahora. Se actualiza cada 30 s.
function RealtimeStrip() {
  const { data, isError } = useRealtime()

  if (isError) return null

  const active = data?.activeVisitors ?? 0
  const label = active === 1 ? 'persona en la tienda ahora' : 'personas en la tienda ahora'

  return (
    <section
      aria-live="polite"
      className="mb-4 flex items-center gap-3 rounded-2xl border border-admin-line bg-admin-surface px-5 py-4 shadow-[0_1px_2px_rgb(16_24_40/0.04)]"
    >
      <p className="flex shrink-0 items-center gap-2.5">
        <span className="relative flex size-2.5" aria-hidden="true">
          {active > 0 && (
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-admin-green opacity-60" />
          )}
          <span className={`relative inline-flex size-2.5 rounded-full ${active > 0 ? 'bg-admin-green' : 'bg-admin-muted/40'}`} />
        </span>
        <span className="text-xl font-semibold tabular-nums text-admin-text">{data ? numberFormatter.format(active) : '—'}</span>
        <span className="text-sm text-admin-muted">{label}</span>
      </p>
    </section>
  )
}

export default RealtimeStrip
