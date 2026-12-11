import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ChevronDown, Clock, Eye, ExternalLink, MousePointerClick, Users } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { SITE_NAME } from '../../config/site'
import { UMAMI_DASHBOARD_URL } from '../../config/analytics'
import {
  useCategoryViews,
  useProductViews,
  useTrafficByHour,
  useTrafficSummary,
  useTrafficTimeSeries,
} from '../../features/analytics/hooks/useAnalytics'
import type { AnalyticsRangeParams, CategoryViews, TimeUnit, TrafficTotals } from '../../features/analytics/types'
import AdminPageHeader from '../components/AdminPageHeader'
import AdminCard from '../components/AdminCard'
import AdminTabs from '../components/AdminTabs'
import KpiCard from '../components/KpiCard'
import ViewsBar from '../components/analytics/ViewsBar'
import RealtimeStrip from '../components/analytics/RealtimeStrip'
import AudienceCards from '../components/analytics/AudienceCards'
import { adminInputClass, adminSecondaryButtonClass } from '../adminStyles'
import RollingNumber from '../../components/RollingNumber'

// ─── Colores de las gráficas (los del panel) ────────────────
// Variables CSS: cambian solas con el modo oscuro
const VISITORS_COLOR = 'var(--color-admin-accent)'
const PAGEVIEWS_COLOR = 'color-mix(in oklab, var(--color-admin-accent) 45%, transparent)'
const GRID_COLOR = 'var(--color-admin-line)'
const AXIS_COLOR = 'var(--color-admin-muted)'

// Cuadro flotante de las gráficas con los colores del panel
const tooltipProps = {
  contentStyle: {
    background: 'var(--color-admin-surface)',
    border: '1px solid var(--color-admin-line)',
    borderRadius: 8,
    color: 'var(--color-admin-text)',
    fontSize: 12,
  },
  labelStyle: { color: 'var(--color-admin-ink)', fontWeight: 600 },
  cursor: { fill: 'var(--color-admin-hover)', stroke: 'var(--color-admin-line)' },
}

// ─── Rango de fechas ────────────────────────────────────────
type RangeOption = '7' | '30' | '90' | 'custom'

const rangeTabs: { value: RangeOption; label: string }[] = [
  { value: '7', label: '7 días' },
  { value: '30', label: '30 días' },
  { value: '90', label: '90 días' },
  { value: 'custom', label: 'Personalizado' },
]

// Fecha de hoy en Colombia, como yyyy-MM-dd
const bogotaDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' })

function todayInBogota(): string {
  return bogotaDate.format(new Date())
}

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const result = new Date(Date.UTC(y, m - 1, d + days))
  return result.toISOString().slice(0, 10)
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1
}

// ─── Formatos ───────────────────────────────────────────────
const numberFormatter = new Intl.NumberFormat('es-CO')
const dayFormatter = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })
const monthFormatter = new Intl.DateTimeFormat('es-CO', { month: 'short', year: 'numeric' })
const hourFormatter = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', hour: 'numeric' })

const formatNumber = (value: number) => numberFormatter.format(value)

// 125 → "2 min 5 s"
function formatDuration(seconds: number): string {
  const total = Math.round(seconds)
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return minutes > 0 ? `${minutes} min ${rest} s` : `${rest} s`
}

// La API manda fechas en hora de Colombia sin zona: se leen como fecha local "de pared"
function parseLocal(date: string): Date {
  const [day, time = '00:00:00'] = date.split('T')
  const [y, m, d] = day.split('-').map(Number)
  const [h, min] = time.split(':').map(Number)
  return new Date(y, m - 1, d, h, min)
}

function formatPointDate(date: string, unit: TimeUnit): string {
  const value = parseLocal(date)
  if (unit === 'Month') return monthFormatter.format(value)
  if (unit === 'Hour') return hourFormatter.format(value)
  return dayFormatter.format(value)
}

// Variación en % frente al periodo anterior; null si antes no había datos
function trend(current: number, previous: number): number | null {
  if (previous === 0) return null
  return ((current - previous) / previous) * 100
}

// ─── Piezas ─────────────────────────────────────────────────
function ChartMessage({ children }: { children: string }) {
  return <p className="flex h-64 items-center justify-center text-sm text-admin-muted">{children}</p>
}

function KpiRow({ current, previous, period }: { current: TrafficTotals; previous: TrafficTotals; period: string }) {
  return (
    <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        title="Visitantes"
        icon={Users}
        value={<RollingNumber value={current.visitors} intro />}
        trend={trend(current.visitors, previous.visitors)}
        period={period}
      />
      <KpiCard
        title="Visitas"
        icon={MousePointerClick}
        value={<RollingNumber value={current.visits} intro />}
        trend={trend(current.visits, previous.visits)}
        period={period}
      />
      <KpiCard
        title="Páginas vistas"
        icon={Eye}
        value={<RollingNumber value={current.pageviews} intro />}
        trend={trend(current.pageviews, previous.pageviews)}
        period={`${current.pagesPerVisit.toLocaleString('es-CO')} por visita`}
      />
      <KpiCard
        title="Duración promedio"
        icon={Clock}
        value={formatDuration(current.avgVisitDurationSeconds)}
        trend={trend(current.avgVisitDurationSeconds, previous.avgVisitDurationSeconds)}
        period={`Rebote ${current.bounceRate.toLocaleString('es-CO')} %`}
      />
    </div>
  )
}

function CategoryRow({ category, max }: { category: CategoryViews; max: number }) {
  const [open, setOpen] = useState(false)
  const hasChildren = category.subcategories.length > 0

  return (
    <li className="py-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        disabled={!hasChildren}
        aria-expanded={hasChildren ? open : undefined}
        className="flex w-full items-center gap-3 text-left disabled:cursor-default"
      >
        <ChevronDown
          size={16}
          strokeWidth={1.75}
          aria-hidden="true"
          className={`shrink-0 text-admin-muted transition-transform ${open ? '' : '-rotate-90'} ${
            hasChildren ? '' : 'invisible'
          }`}
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate text-sm font-medium text-admin-text">{category.name}</span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-admin-text">
              {formatNumber(category.totalViews)}
            </span>
          </span>
          <span className="mt-1.5 block">
            <ViewsBar value={category.totalViews} max={max} />
          </span>
          <span className="mt-1 block text-[11px] text-admin-muted">
            {formatNumber(category.views)} en la categoría · {formatNumber(category.productViews)} vistas de productos
          </span>
        </span>
      </button>

      {open && hasChildren && (
        <ul className="ml-7 mt-2 space-y-2 border-l border-admin-line pl-4">
          {category.subcategories.map((sub) => (
            <li key={sub.categoryId ?? sub.name}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-[13px] text-admin-text">{sub.name}</span>
                <span className="shrink-0 text-[13px] font-medium tabular-nums text-admin-text">
                  {formatNumber(sub.totalViews)}
                </span>
              </div>
              <div className="mt-1">
                <ViewsBar value={sub.totalViews} max={max} />
              </div>
              <p className="mt-0.5 text-[11px] text-admin-muted">{formatNumber(sub.productViews)} vistas de productos</p>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

// ─── Página ─────────────────────────────────────────────────
function AdminAnalyticsPage() {
  const today = todayInBogota()
  const [option, setOption] = useState<RangeOption>('30')
  const [customFrom, setCustomFrom] = useState(addDays(today, -29))
  const [customTo, setCustomTo] = useState(today)
  const [unit, setUnit] = useState<TimeUnit>('Day')

  const range = useMemo<AnalyticsRangeParams>(() => {
    if (option === 'custom') return { from: customFrom, to: customTo }
    return { from: addDays(today, -(Number(option) - 1)), to: today }
  }, [option, customFrom, customTo, today])

  const days = daysBetween(range.from, range.to)
  const validRange = days >= 1 && days <= 366
  const allowHour = days <= 31
  const effectiveUnit: TimeUnit = unit === 'Hour' && !allowHour ? 'Day' : unit

  const summary = useTrafficSummary(range)
  const series = useTrafficTimeSeries(range, effectiveUnit)
  const hours = useTrafficByHour(range)
  const products = useProductViews(range, 10)
  const categories = useCategoryViews(range)

  const period = option === 'custom' ? `${days} días` : `Últimos ${option} días`
  const seriesData = (series.data ?? []).map((point) => ({
    ...point,
    label: formatPointDate(point.date, effectiveUnit),
  }))
  const maxProductViews = Math.max(0, ...(products.data ?? []).map((p) => p.views))
  const maxCategoryViews = Math.max(0, ...(categories.data ?? []).map((c) => c.totalViews))
  const busiestHour = (hours.data ?? []).reduce<{ hour: number; visitors: number } | null>(
    (best, bucket) => (bucket.visitors > (best?.visitors ?? 0) ? bucket : best),
    null,
  )

  const unitTabs = [
    ...(allowHour ? [{ value: 'Hour' as const, label: 'Hora' }] : []),
    { value: 'Day' as const, label: 'Día' },
    { value: 'Month' as const, label: 'Mes' },
  ]

  return (
    <>
      <title>{`Estadísticas | Admin ${SITE_NAME}`}</title>

      <AdminPageHeader
        title="Estadísticas"
        description="Tráfico de la tienda: visitas, horarios y lo más visto. Hora de Colombia; el panel admin no se cuenta."
        actions={
          UMAMI_DASHBOARD_URL && (
            <a href={UMAMI_DASHBOARD_URL} target="_blank" rel="noreferrer" className={adminSecondaryButtonClass}>
              <ExternalLink size={14} strokeWidth={1.75} aria-hidden="true" />
              Ver en Umami
            </a>
          )
        }
      />

      <RealtimeStrip />

      {/* Rango */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <AdminTabs label="Rango de fechas" tabs={rangeTabs} value={option} onChange={setOption} />
        {option === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-admin-muted">
            <label className="flex items-center gap-2">
              Desde
              <input
                type="date"
                value={customFrom}
                max={customTo}
                onChange={(e) => e.target.value && setCustomFrom(e.target.value)}
                className={`${adminInputClass} w-auto py-1.5`}
              />
            </label>
            <label className="flex items-center gap-2">
              Hasta
              <input
                type="date"
                value={customTo}
                min={customFrom}
                max={today}
                onChange={(e) => e.target.value && setCustomTo(e.target.value)}
                className={`${adminInputClass} w-auto py-1.5`}
              />
            </label>
          </div>
        )}
      </div>

      {!validRange && (
        <p className="mb-4 rounded-xl border border-admin-danger-line bg-admin-danger-soft px-4 py-3 text-sm text-admin-danger">
          El rango debe tener entre 1 y 366 días.
        </p>
      )}

      {summary.isError && (
        <p className="mb-4 rounded-xl border border-admin-warning-line bg-admin-warning-soft px-4 py-3 text-sm text-admin-warning-ink">
          {summary.error.message}
        </p>
      )}

      {summary.data ? (
        <KpiRow current={summary.data.current} previous={summary.data.previous} period={period} />
      ) : (
        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {['Visitantes', 'Visitas', 'Páginas vistas', 'Duración promedio'].map((title) => (
            <KpiCard key={title} title={title} icon={Users} value={null} period={period} />
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AdminCard
          title="Visitas en el tiempo"
          description="Visitantes y páginas vistas por intervalo"
          className="lg:col-span-3"
          actions={<AdminTabs label="Agrupar por" tabs={unitTabs} value={effectiveUnit} onChange={setUnit} />}
        >
          {series.isPending ? (
            <ChartMessage>Cargando...</ChartMessage>
          ) : seriesData.length === 0 ? (
            <ChartMessage>Aún no hay visitas en este rango</ChartMessage>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={seriesData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="visitorsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={VISITORS_COLOR} stopOpacity={0.2} />
                      <stop offset="100%" stopColor={VISITORS_COLOR} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={GRID_COLOR} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: AXIS_COLOR }} tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: AXIS_COLOR }} tickLine={false} axisLine={false} />
                  <Tooltip {...tooltipProps} formatter={(value: number) => formatNumber(value)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="pageviews"
                    name="Páginas vistas"
                    stroke={PAGEVIEWS_COLOR}
                    fill="transparent"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="visitors"
                    name="Visitantes"
                    stroke={VISITORS_COLOR}
                    fill="url(#visitorsFill)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </AdminCard>

        <AdminCard
          title="Horas de ingreso"
          description={
            busiestHour ? `La hora con más visitantes es de ${busiestHour.hour}:00 a ${busiestHour.hour}:59` : 'Visitantes por hora del día'
          }
          className="lg:col-span-3"
        >
          {hours.isPending ? (
            <ChartMessage>Cargando...</ChartMessage>
          ) : !busiestHour ? (
            <ChartMessage>Aún no hay visitas en este rango</ChartMessage>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hours.data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke={GRID_COLOR} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="hour"
                    tickFormatter={(hour: number) => `${hour}h`}
                    tick={{ fontSize: 11, fill: AXIS_COLOR }}
                    tickLine={false}
                    axisLine={false}
                    interval={1}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: AXIS_COLOR }} tickLine={false} axisLine={false} />
                  <Tooltip
                    {...tooltipProps}
                    labelFormatter={(hour: number) => `${hour}:00 – ${hour}:59`}
                    formatter={(value: number) => formatNumber(value)}
                  />
                  <Bar dataKey="visitors" name="Visitantes" fill={VISITORS_COLOR} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </AdminCard>

        <AudienceCards range={range} />

        <AdminCard title="Productos más vistos" description="Visitas a la página de cada producto" className="lg:col-span-2">
          {products.isPending ? (
            <ChartMessage>Cargando...</ChartMessage>
          ) : (products.data ?? []).length === 0 ? (
            <ChartMessage>Aún no hay vistas de productos</ChartMessage>
          ) : (
            <ol className="space-y-3">
              {products.data!.map((product, index) => (
                <li key={product.productId} className="flex items-center gap-3">
                  <span className="w-5 shrink-0 text-right text-xs font-semibold tabular-nums text-admin-muted">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      {product.exists ? (
                        <Link
                          to={`/admin/productos/${product.productId}`}
                          className="truncate text-sm font-medium text-admin-text hover:text-admin-accent"
                        >
                          {product.name}
                        </Link>
                      ) : (
                        <span className="truncate text-sm text-admin-muted">Producto eliminado (#{product.productId})</span>
                      )}
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-admin-text">
                        {formatNumber(product.views)}
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <ViewsBar value={product.views} max={maxProductViews} />
                    </div>
                    {product.categoryName && (
                      <p className="mt-0.5 text-[11px] text-admin-muted">{product.categoryName}</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </AdminCard>

        <AdminCard title="Categorías" description="Toca una categoría para ver sus subcategorías">
          {categories.isPending ? (
            <ChartMessage>Cargando...</ChartMessage>
          ) : maxCategoryViews === 0 && (categories.data ?? []).every((c) => c.productViews === 0) ? (
            <ChartMessage>Aún no hay vistas de categorías</ChartMessage>
          ) : (
            <ul className="divide-y divide-admin-row-line">
              {categories.data!.map((category) => (
                <CategoryRow key={category.categoryId ?? category.name} category={category} max={maxCategoryViews} />
              ))}
            </ul>
          )}
        </AdminCard>
      </div>
    </>
  )
}

export default AdminAnalyticsPage
