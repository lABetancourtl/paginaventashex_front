import { Link } from 'react-router'
import { ArrowRight, Clock, ShoppingCart, Tag, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAdminCartMetrics } from '../../../features/adminCarts/hooks/useAdminCarts'
import { ABANDONED_DAYS_OPTIONS } from '../../../features/adminCarts/types'
import { formatCOP } from '../../../utils/formatters'
import { m } from 'motion/react'
import RollingNumber from '../../../components/RollingNumber'

interface MetricCardProps {
  title: string
  icon: LucideIcon
  value: ReactNode // null = cargando
  children?: ReactNode
  isFetching?: boolean
}

function MetricCard({ title, icon: Icon, value, children, isFetching }: MetricCardProps) {
  return (
    <section className="flex flex-col gap-3 rounded-[14px] border border-admin-line bg-admin-surface px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[13px] font-medium text-admin-gray-600">{title}</h2>
        <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-lg bg-admin-bg text-admin-muted">
          <Icon size={16} strokeWidth={1.75} />
        </span>
      </div>
      {value === null ? (
        <span aria-label="Cargando" className="h-[26px] w-28 animate-pulse rounded-md bg-admin-bg" />
      ) : (
        <p
          className={`text-[26px] font-semibold leading-none tracking-tight tabular-nums text-admin-ink transition-opacity ${isFetching ? 'opacity-50' : ''}`}
        >
          {value}
        </p>
      )}
      {children}
    </section>
  )
}

// Barra usuarios / invitados
function SplitBar({ user, guest, format }: { user: number; guest: number; format: (value: number) => string }) {
  const total = user + guest
  const userPercent = total > 0 ? (user / total) * 100 : 0
  return (
    <div className="mt-auto space-y-1.5">
      <div aria-hidden="true" className="flex h-1.5 overflow-hidden rounded-full bg-admin-gray-100">
        {total > 0 && (
          <>
            {/* Las dos partes crecen desde cero al aparecer */}
            <m.span
              className="bg-admin-accent"
              initial={{ width: 0 }}
              animate={{ width: `${userPercent}%` }}
              transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
            />
            <m.span
              className="bg-admin-gray-400"
              initial={{ width: 0 }}
              animate={{ width: `${100 - userPercent}%` }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </>
        )}
      </div>
      <dl className="flex justify-between gap-2 text-xs text-admin-gray-600">
        <div className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2 rounded-full bg-admin-accent" />
          <dt>Usuarios</dt>
          <dd className="font-semibold tabular-nums text-admin-ink">{format(user)}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2 rounded-full bg-admin-gray-400" />
          <dt>Invitados</dt>
          <dd className="font-semibold tabular-nums text-admin-ink">{format(guest)}</dd>
        </div>
      </dl>
    </div>
  )
}

interface CartMetricsCardsProps {
  abandonedDays: number
  onAbandonedDaysChange: (days: number) => void
}

// Demanda aún no comprada: un carrito se vacía cuando el cliente crea su pedido
function CartMetricsCards({ abandonedDays, onAbandonedDaysChange }: CartMetricsCardsProps) {
  const metrics = useAdminCartMetrics(abandonedDays)
  const data = metrics.data

  if (metrics.error && !data) {
    return (
      <p role="alert" className="mb-4 rounded-[12px] border border-admin-danger-line bg-admin-danger-soft px-4 py-3 text-sm text-admin-danger">
        No pudimos cargar las métricas de carritos: {metrics.error.message}
      </p>
    )
  }

  const count = (value: number) => value.toLocaleString('es-CO')

  return (
    <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard title="Carritos activos" icon={ShoppingCart} value={data ? <RollingNumber value={data.activeCarts} intro /> : null}>
        {data && (
          <>
            <p className="text-xs text-admin-gray-500">{count(data.totalUnits)} unidades en total</p>
            <SplitBar user={data.userCarts} guest={data.guestCarts} format={count} />
          </>
        )}
      </MetricCard>

      <MetricCard title="Valor en carritos" icon={Wallet} value={data ? <RollingNumber value={data.totalValue} currency intro /> : null}>
        {data && (
          <>
            <p className="text-xs text-admin-gray-500">Dinero potencial aún sin comprar</p>
            <SplitBar user={data.userCartsValue} guest={data.guestCartsValue} format={formatCOP} />
          </>
        )}
      </MetricCard>

      <MetricCard title="Ticket promedio" icon={Tag} value={data ? <RollingNumber value={data.averageValue} currency intro /> : null}>
        {data && <SplitBar user={data.userCartsAverageValue} guest={data.guestCartsAverageValue} format={formatCOP} />}
      </MetricCard>

      <MetricCard
        title="Abandonados"
        icon={Clock}
        value={data ? <RollingNumber value={data.abandonedCarts} intro /> : null}
        isFetching={metrics.isPlaceholderData}
      >
        <div role="radiogroup" aria-label="Días sin actividad" className="flex gap-1">
          {ABANDONED_DAYS_OPTIONS.map((days) => (
            <button
              key={days}
              type="button"
              role="radio"
              aria-checked={abandonedDays === days}
              onClick={() => onAbandonedDaysChange(days)}
              className={`rounded-md px-2 py-0.5 text-xs font-medium tabular-nums transition-colors ${
                abandonedDays === days
                  ? 'bg-admin-ink text-admin-on-ink'
                  : 'bg-admin-bg text-admin-gray-600 hover:text-admin-ink'
              }`}
            >
              {days} días
            </button>
          ))}
        </div>
        {data && (
          <div className="mt-auto flex items-center justify-between gap-2 text-xs">
            <span className="text-admin-gray-600">
              <span className="font-semibold tabular-nums text-admin-ink">{formatCOP(data.abandonedValue)}</span> sin
              actividad hace {abandonedDays}+ días
            </span>
            <Link
              to={`/admin/carritos?inactivos=${abandonedDays}`}
              className="inline-flex shrink-0 items-center gap-1 font-medium text-admin-accent hover:underline"
            >
              Ver
              <ArrowRight size={12} strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        )}
      </MetricCard>
    </div>
  )
}

export default CartMetricsCards
