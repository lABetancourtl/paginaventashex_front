import { Monitor, Smartphone, Tablet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useAudience } from '../../../features/analytics/hooks/useAnalytics'
import type { AnalyticsRangeParams, AudienceItem } from '../../../features/analytics/types'
import AdminCard from '../AdminCard'
import AdminTabs from '../AdminTabs'
import ViewsBar from './ViewsBar'
import { useState } from 'react'

const numberFormatter = new Intl.NumberFormat('es-CO')
const countryNames = new Intl.DisplayNames(['es'], { type: 'region' })

const devices: Record<string, { label: string; icon: LucideIcon }> = {
  mobile: { label: 'Celular', icon: Smartphone },
  computer: { label: 'Computador', icon: Monitor },
  tablet: { label: 'Tablet', icon: Tablet },
}

function countryName(code: string): string {
  if (!code) return 'Desconocido'
  try {
    return countryNames.of(code.toUpperCase()) ?? code
  } catch {
    return code
  }
}

function Message({ children }: { children: string }) {
  return <p className="flex h-40 items-center justify-center px-4 text-center text-sm text-admin-muted">{children}</p>
}

function ItemRow({ label, item, max, icon: Icon }: { label: string; item: AudienceItem; max: number; icon?: LucideIcon }) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2 text-sm text-admin-text">
          {Icon && <Icon size={15} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-admin-muted" />}
          <span className="truncate">{label}</span>
        </span>
        <span className="shrink-0 text-sm tabular-nums text-admin-text">
          <span className="font-semibold">{item.percent.toLocaleString('es-CO')} %</span>
          <span className="ml-1.5 text-xs text-admin-muted">({numberFormatter.format(item.visitors)})</span>
        </span>
      </div>
      <div className="mt-1.5">
        <ViewsBar value={item.visitors} max={max} />
      </div>
    </li>
  )
}

type LocationTab = 'countries' | 'cities'

// Dispositivos y ubicación de los visitantes del rango
function AudienceCards({ range }: { range: AnalyticsRangeParams }) {
  const { data, isPending, isError } = useAudience(range)
  const [tab, setTab] = useState<LocationTab>('countries')

  const locations = (tab === 'countries' ? data?.countries : data?.cities) ?? []
  const known = locations.filter((item) => item.value !== '')
  const maxDevice = Math.max(0, ...(data?.devices ?? []).map((d) => d.visitors))
  const maxLocation = Math.max(0, ...known.map((d) => d.visitors))

  const deviceContent = isPending ? (
    <Message>Cargando...</Message>
  ) : isError ? (
    <Message>No se pudo cargar</Message>
  ) : data.devices.length === 0 ? (
    <Message>Aún no hay visitas en este rango</Message>
  ) : (
    <ul className="space-y-4">
      {data.devices.map((item) => {
        const device = devices[item.value]
        return (
          <ItemRow
            key={item.value || 'unknown'}
            label={device?.label ?? 'Otro'}
            icon={device?.icon}
            item={item}
            max={maxDevice}
          />
        )
      })}
    </ul>
  )

  const locationContent = isPending ? (
    <Message>Cargando...</Message>
  ) : isError ? (
    <Message>No se pudo cargar</Message>
  ) : known.length === 0 ? (
    <Message>
      La ubicación aparece con visitas desde internet; las de tu red local se ven como desconocidas.
    </Message>
  ) : (
    <ul className="space-y-4">
      {known.map((item) => (
        <ItemRow
          key={item.value}
          label={tab === 'countries' ? countryName(item.value) : item.value}
          item={item}
          max={maxLocation}
        />
      ))}
    </ul>
  )

  return (
    <>
      <AdminCard title="Dispositivos" description="Desde dónde navegan tus visitantes">
        {deviceContent}
      </AdminCard>

      <AdminCard
        title="Ubicación"
        description="Según la IP del visitante"
        className="lg:col-span-2"
        actions={
          <AdminTabs
            label="Ver ubicación por"
            tabs={[
              { value: 'countries', label: 'Países' },
              { value: 'cities', label: 'Ciudades' },
            ]}
            value={tab}
            onChange={setTab}
          />
        }
      >
        {locationContent}
      </AdminCard>
    </>
  )
}

export default AudienceCards
