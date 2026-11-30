import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { ArrowDownWideNarrow, Check, Clock, CloudOff, Copy, Mail, RotateCw } from 'lucide-react'
import { SITE_NAME } from '../../config/site'
import { useAdminCarts } from '../../features/adminCarts/hooks/useAdminCarts'
import { formatColombiaDateTime, formatRelative } from '../../features/adminCarts/formatters'
import { ABANDONED_DAYS_OPTIONS } from '../../features/adminCarts/types'
import type { AdminCartSummaryItem, CartSortBy, CartTypeFilter } from '../../features/adminCarts/types'
import { formatCOP } from '../../utils/formatters'
import AdminPageHeader from '../components/AdminPageHeader'
import AdminPagination from '../components/AdminPagination'
import AdminSearchInput from '../components/inventory/AdminSearchInput'
import { FilterChip } from '../components/inventory/InventoryParts'
import { CartSectionTabs, CartTypeBadge } from '../components/carts/CartParts'
import CartMetricsCards from '../components/carts/CartMetricsCards'
import AdminSelect from '../components/inventory/AdminSelect'
import { adminIconButtonClass, adminOutlineButtonClass, adminTdClass, adminThClass } from '../adminStyles'

// ─── Valores de la URL ↔ valores de la API ──────────────────
const typeOptions: { param: string | null; value: CartTypeFilter; label: string }[] = [
  { param: null, value: 'All', label: 'Todos' },
  { param: 'usuarios', value: 'User', label: 'Usuarios' },
  { param: 'invitados', value: 'Guest', label: 'Invitados' },
]

const sortOptions: { param: string | null; value: CartSortBy; label: string }[] = [
  { param: null, value: 'LastActivity', label: 'Última actividad' },
  { param: 'total', value: 'Total', label: 'Mayor total' },
  { param: 'creado', value: 'Created', label: 'Más recientes' },
]

const activityOptions = [
  { value: '', label: 'Cualquier actividad' },
  ...ABANDONED_DAYS_OPTIONS.map((days) => ({ value: String(days), label: `Inactivos hace ${days}+ días` })),
]

const pillClass ='flex h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[9px] border px-3 text-[13px] font-medium transition-colors'
const pillOn = 'border-admin-ink bg-admin-ink text-admin-on-ink'
const pillOff = 'border-admin-gray-200 bg-admin-surface text-admin-gray-700 hover:border-admin-gray-300'

function parseNonNegative(value: string | null): number | null {
  if (value === null || value === '') return null
  const number = Number(value)
  return Number.isInteger(number) && number >= 0 ? number : null
}

function parsePositive(value: string | null): number | null {
  const number = parseNonNegative(value)
  return number !== null && number > 0 ? number : null
}

// ─── Cliente: nombre + email, o "Invitado" ──────────────────
function CustomerCell({ cart }: { cart: AdminCartSummaryItem }) {
  if (cart.type === 'Guest') return <span className="text-[13px] text-admin-gray-500">Invitado</span>
  return (
    <span className="block min-w-0">
      <span className="block truncate font-medium text-admin-ink">{cart.usuarioNombre ?? 'Sin nombre'}</span>
      <span className="block truncate text-xs text-admin-gray-600">{cart.usuarioEmail}</span>
    </span>
  )
}

// Copiar el email o escribirle, sin abrir el detalle
function EmailActions({ email }: { email: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Sin permiso para el portapapeles: no pasa nada
    }
  }
  return (
    <span className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={copy} aria-label={`Copiar ${email}`} title="Copiar email" className={adminIconButtonClass}>
        {copied ? <Check size={15} strokeWidth={2} aria-hidden="true" /> : <Copy size={15} strokeWidth={1.75} aria-hidden="true" />}
      </button>
      <a href={`mailto:${email}`} aria-label={`Escribir a ${email}`} title="Escribir email" className={adminIconButtonClass}>
        <Mail size={15} strokeWidth={1.75} aria-hidden="true" />
      </a>
    </span>
  )
}

function AdminCartsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  // ─── Filtros leídos de la URL ─────────────────────────────
  const typeParam = searchParams.get('tipo')
  const type = typeOptions.find((option) => option.param === typeParam) ?? typeOptions[0]
  const sortParam = searchParams.get('orden')
  const sort = sortOptions.find((option) => option.param === sortParam) ?? sortOptions[0]
  const search = searchParams.get('q') ?? ''
  const inactiveDays = parseNonNegative(searchParams.get('inactivos'))
  const includeEmpty = searchParams.get('vacios') === '1'
  const page = parsePositive(searchParams.get('page')) ?? 1

  const abandonedParam = parsePositive(searchParams.get('abandono'))
  const abandonedDays = ABANDONED_DAYS_OPTIONS.find((days) => days === abandonedParam) ?? ABANDONED_DAYS_OPTIONS[0]

  // El buscador solo encuentra usuarios: con "Invitados" no tiene sentido
  const searchDisabled = type.value === 'Guest'

  const carts = useAdminCarts({
    type: type.value,
    withItems: !includeEmpty,
    inactiveDays: inactiveDays ?? undefined,
    search: (!searchDisabled && search) || undefined,
    sortBy: sort.value,
    page,
  })

  const updateParams = (changes: Record<string, string | null>, { replace = false, keepPage = false } = {}) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === '') next.delete(key)
          else next.set(key, value)
        }
        if (!keepPage) next.delete('page')
        return next
      },
      { replace },
    )
  }

  const getPageHref = (targetPage: number) => {
    const next = new URLSearchParams(searchParams)
    if (targetPage === 1) next.delete('page')
    else next.set('page', String(targetPage))
    const query = next.toString()
    return query ? `${pathname}?${query}` : pathname
  }

  const hasFilters = search !== '' || type.value !== 'All' || inactiveDays !== null || includeEmpty
  const clearFilters = () => updateParams({ q: null, tipo: null, inactivos: null, vacios: null })

  // Un número de días que no está en el desplegable (llega por URL) se muestra como pastilla
  const isCustomInactive = inactiveDays !== null && !ABANDONED_DAYS_OPTIONS.some((days) => days === inactiveDays)

  const detailHref = (cart: AdminCartSummaryItem) => `/admin/carritos/${cart.id}`
  const items = carts.data?.items ?? []

  // ─── Contenido según el estado ────────────────────────────
  let content
  if (carts.isPending) {
    content = (
      <div className="space-y-px" aria-busy="true">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-[62px] animate-pulse border-t border-admin-row-line bg-admin-gray-50 first:border-t-0" />
        ))}
      </div>
    )
  } else if (carts.error) {
    content = (
      <div role="alert" className="flex flex-col items-center gap-2 px-6 pb-[60px] pt-14 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-admin-danger-soft text-admin-danger">
          <CloudOff size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p className="mt-1 text-[15px] font-semibold">No pudimos cargar los carritos</p>
        <p className="max-w-[340px] text-sm text-admin-gray-600">{carts.error.message}</p>
        <button type="button" onClick={() => carts.refetch()} className={`${adminOutlineButtonClass} mt-2`}>
          <RotateCw size={14} strokeWidth={1.75} aria-hidden="true" />
          Reintentar
        </button>
      </div>
    )
  } else if (items.length === 0) {
    content = (
      <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
        <p className="text-[15px] font-semibold">{hasFilters ? 'Ningún carrito coincide' : 'No hay carritos con productos'}</p>
        <p className="text-sm text-admin-gray-600">
          {hasFilters ? 'Prueba con otra búsqueda o quita los filtros.' : 'Aquí verás lo que los clientes agregan a su bolsa.'}
        </p>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className={`${adminOutlineButtonClass} mt-1.5`}>
            Limpiar filtros
          </button>
        )}
      </div>
    )
  } else {
    content = (
      <>
        <div aria-busy={carts.isPlaceholderData} className={`transition-opacity ${carts.isPlaceholderData ? 'opacity-50' : ''}`}>
          {/* Computador: tabla */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[920px] text-sm">
              <thead>
                <tr>
                  <th className={`${adminThClass} pl-5`}>Tipo</th>
                  <th className={adminThClass}>Cliente</th>
                  <th className={`${adminThClass} text-right`}>Productos</th>
                  <th className={`${adminThClass} text-right`}>Unidades</th>
                  <th className={`${adminThClass} text-right`}>Total</th>
                  <th className={adminThClass}>Última actividad</th>
                  <th className={adminThClass}>Creado</th>
                  <th className={adminThClass}>
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((cart) => (
                  <tr
                    key={cart.id}
                    onClick={() => navigate(detailHref(cart))}
                    className="cursor-pointer border-t border-admin-row-line transition-colors hover:bg-admin-gray-50"
                  >
                    <td className={`${adminTdClass} pl-5`}>
                      <CartTypeBadge type={cart.type} />
                    </td>
                    <td className={`${adminTdClass} max-w-[280px]`}>
                      <Link to={detailHref(cart)} onClick={(e) => e.stopPropagation()} className="block hover:underline">
                        <CustomerCell cart={cart} />
                      </Link>
                    </td>
                    <td className={`${adminTdClass} text-right tabular-nums`}>{cart.itemsCount}</td>
                    <td className={`${adminTdClass} text-right tabular-nums`}>{cart.units}</td>
                    <td className={`${adminTdClass} text-right font-semibold tabular-nums`}>{formatCOP(cart.total)}</td>
                    <td className={`${adminTdClass} whitespace-nowrap text-[13px] text-admin-gray-700`} title={formatColombiaDateTime(cart.updatedAtUtc)}>
                      {formatRelative(cart.updatedAtUtc)}
                    </td>
                    <td className={`${adminTdClass} whitespace-nowrap text-[13px] text-admin-gray-600`}>
                      {formatColombiaDateTime(cart.createdAtUtc)}
                    </td>
                    <td className="py-3.5 pl-2 pr-4">
                      <div className="flex justify-end">{cart.usuarioEmail && <EmailActions email={cart.usuarioEmail} />}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Celular: tarjetas */}
          <ul className="md:hidden">
            {items.map((cart) => (
              <li key={cart.id} className="flex items-start gap-3 border-t border-admin-row-line px-4 py-3.5 first:border-t-0">
                <Link to={detailHref(cart)} className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <CartTypeBadge type={cart.type} />
                    <span className="text-xs text-admin-gray-500">{formatRelative(cart.updatedAtUtc)}</span>
                  </div>
                  <CustomerCell cart={cart} />
                  <p className="text-xs text-admin-gray-600">
                    {cart.itemsCount} {cart.itemsCount === 1 ? 'producto' : 'productos'} · {cart.units}{' '}
                    {cart.units === 1 ? 'unidad' : 'unidades'} ·{' '}
                    <span className="font-semibold text-admin-ink">{formatCOP(cart.total)}</span>
                  </p>
                </Link>
                {cart.usuarioEmail && <EmailActions email={cart.usuarioEmail} />}
              </li>
            ))}
          </ul>
        </div>

        <AdminPagination
          currentPage={carts.data.page}
          totalPages={carts.data.totalPages}
          totalItems={carts.data.totalItems}
          pageItemCount={items.length}
          noun={['carrito', 'carritos']}
          getPageHref={getPageHref}
        />
      </>
    )
  }

  const totalItems = carts.data?.totalItems

  return (
    <>
      <title>{`Carritos | Admin ${SITE_NAME}`}</title>

      <AdminPageHeader
        title="Carritos"
        description={
          totalItems !== undefined
            ? `${totalItems} ${totalItems === 1 ? 'carrito' : 'carritos'}${hasFilters ? ' con estos filtros' : ' con productos'}`
            : 'Lo que los clientes tienen en su bolsa y aún no han comprado.'
        }
      />

      <CartSectionTabs />

      <CartMetricsCards
        abandonedDays={abandonedDays}
        onAbandonedDaysChange={(days) =>
          updateParams({ abandono: days === ABANDONED_DAYS_OPTIONS[0] ? null : String(days) }, { replace: true, keepPage: true })
        }
      />

      <div className="flex flex-col gap-4">
        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <AdminSearchInput
            value={searchDisabled ? '' : search}
            onChange={(value) => updateParams({ q: value }, { replace: true })}
            label="Buscar carritos"
            placeholder={searchDisabled ? 'La búsqueda no incluye invitados' : 'Buscar por email, nombre o apellido'}
            className={`flex-[1_1_260px] ${searchDisabled ? 'pointer-events-none opacity-50' : ''}`}
          />
          <div className="flex max-w-full flex-wrap items-center gap-1.5">
            {/* Tipo: control segmentado, como en el resto del panel */}
            <div
              role="radiogroup"
              aria-label="Tipo de carrito"
              className="flex h-[38px] shrink-0 items-center gap-0.5 rounded-[9px] border border-admin-gray-200 bg-admin-surface p-0.5"
            >
              {typeOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={type.value === option.value}
                  onClick={() => updateParams({ tipo: option.param, ...(option.value === 'Guest' ? { q: null } : {}) })}
                  className={`h-full rounded-[7px] px-3 text-[13px] font-medium transition-colors ${
                    type.value === option.value ? 'bg-admin-ink text-admin-on-ink' : 'text-admin-gray-700 hover:bg-admin-hover'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {isCustomInactive ? (
              <FilterChip onRemove={() => updateParams({ inactivos: null })}>Inactivos hace {inactiveDays}+ días</FilterChip>
            ) : (
              <AdminSelect
                label="Actividad"
                icon={Clock}
                options={activityOptions}
                value={inactiveDays === null ? '' : String(inactiveDays)}
                onChange={(value) => updateParams({ inactivos: value || null })}
                highlighted={inactiveDays !== null}
              />
            )}

            <AdminSelect
              label="Ordenar por"
              icon={ArrowDownWideNarrow}
              options={sortOptions.map((option) => ({ value: option.param ?? '', label: option.label }))}
              value={sort.param ?? ''}
              onChange={(value) => updateParams({ orden: value || null })}
              highlighted={sort.param !== null}
            />

            <button
              type="button"
              aria-pressed={includeEmpty}
              onClick={() => updateParams({ vacios: includeEmpty ? null : '1' })}
              className={`${pillClass} ${includeEmpty ? pillOn : pillOff}`}
            >
              Incluir vacíos
            </button>
          </div>
        </div>

        <section className="overflow-hidden rounded-[14px] border border-admin-line bg-admin-surface">{content}</section>
      </div>
    </>
  )
}

export default AdminCartsPage
