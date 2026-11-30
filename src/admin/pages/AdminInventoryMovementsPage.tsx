import { useId } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { CloudOff, RotateCw, Warehouse } from 'lucide-react'
import { SITE_NAME } from '../../config/site'
import { useStockMovements } from '../../features/inventory/hooks/useInventory'
import {
  formatShortDateTime,
  localDateToUtcIso,
  MOVEMENT_TYPE_VALUES,
  MOVEMENT_TYPES,
  variantLabel,
} from '../../features/inventory/movementTypes'
import type { StockMovement, StockMovementType } from '../../features/inventory/types'
import AdminPageHeader from '../components/AdminPageHeader'
import AdminPagination from '../components/AdminPagination'
import AdminSearchInput from '../components/inventory/AdminSearchInput'
import AdminMultiSelect from '../components/inventory/AdminMultiSelect'
import { FilterChip, MovementTypeBadge, SignedQuantity } from '../components/inventory/InventoryParts'
import { adminOutlineButtonClass, adminTdClass, adminThClass } from '../adminStyles'

const typeOptions = MOVEMENT_TYPE_VALUES.map((value) => ({ value, label: MOVEMENT_TYPES[value].label }))

const dateInputClass =
  'h-[38px] rounded-[9px] border border-admin-gray-200 bg-admin-surface px-2.5 text-[13px] text-admin-ink transition-colors hover:border-admin-gray-300 focus:border-admin-accent focus:outline-none focus:ring-4 focus:ring-admin-accent/10'

function parsePositive(value: string | null): number | null {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : null
}

function parseTypes(value: string | null): StockMovementType[] {
  return (value ?? '').split(',').filter((type): type is StockMovementType => type in MOVEMENT_TYPES)
}

function isDate(value: string | null): value is string {
  return value !== null && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function OrderLink({ orderId }: { orderId: number | null }) {
  if (orderId === null) return <span className="text-admin-gray-400">—</span>
  return (
    <Link to={`/admin/pedidos/${orderId}`} className="font-medium text-admin-accent hover:underline">
      #{orderId}
    </Link>
  )
}

function Author({ movement }: { movement: StockMovement }) {
  return movement.createdByEmail ? (
    <span className="block max-w-[180px] truncate" title={movement.createdByEmail}>
      {movement.createdByEmail}
    </span>
  ) : (
    <span className="text-admin-gray-500">Sistema</span>
  )
}

function AdminInventoryMovementsPage() {
  const baseId = useId()
  const [searchParams, setSearchParams] = useSearchParams()
  const { pathname } = useLocation()

  // ─── Filtros leídos de la URL ─────────────────────────────
  const search = searchParams.get('q') ?? ''
  const types = parseTypes(searchParams.get('tipos'))
  const desdeParam = searchParams.get('desde')
  const hastaParam = searchParams.get('hasta')
  const desde = isDate(desdeParam) ? desdeParam : ''
  const hasta = isDate(hastaParam) ? hastaParam : ''
  const productId = parsePositive(searchParams.get('producto'))
  const variantId = parsePositive(searchParams.get('variante'))
  const orderId = parsePositive(searchParams.get('pedido'))
  const page = parsePositive(searchParams.get('page')) ?? 1

  const movements = useStockMovements({
    search: search || undefined,
    types: types.length > 0 ? types : undefined,
    // Fechas locales → UTC. "Hasta" es exclusiva en la API: se envía el día siguiente
    from: desde ? localDateToUtcIso(desde) : undefined,
    to: hasta ? localDateToUtcIso(hasta, 1) : undefined,
    productId: productId ?? undefined,
    variantId: variantId ?? undefined,
    orderId: orderId ?? undefined,
    page,
  })

  const updateParams = (changes: Record<string, string | null>, replace = false) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === '') next.delete(key)
          else next.set(key, value)
        }
        next.delete('page')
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

  const hasFilters =
    search !== '' || types.length > 0 || desde !== '' || hasta !== '' || productId !== null || variantId !== null || orderId !== null
  const clearFilters = () =>
    updateParams({ q: null, tipos: null, desde: null, hasta: null, producto: null, variante: null, pedido: null })

  const items = movements.data?.items ?? []
  const first = items[0]
  const productName = productId !== null ? items.find((item) => item.productId === productId)?.productName : undefined
  const variantMovement = variantId !== null ? items.find((item) => item.variantId === variantId) : undefined
  const showCurrentStock = page === 1 && search === '' && types.length === 0 && desde === '' && hasta === ''

  // ─── Contenido según el estado ────────────────────────────
  let content
  if (movements.isPending) {
    content = (
      <div className="space-y-px" aria-busy="true">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-[58px] animate-pulse border-t border-admin-row-line bg-admin-gray-50 first:border-t-0" />
        ))}
      </div>
    )
  } else if (movements.error) {
    content = (
      <div role="alert" className="flex flex-col items-center gap-2 px-6 pb-[60px] pt-14 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-admin-danger-soft text-admin-danger">
          <CloudOff size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p className="mt-1 text-[15px] font-semibold">No pudimos cargar los movimientos</p>
        <p className="max-w-[340px] text-sm text-admin-gray-600">{movements.error.message}</p>
        <button type="button" onClick={() => movements.refetch()} className={`${adminOutlineButtonClass} mt-2`}>
          <RotateCw size={14} strokeWidth={1.75} aria-hidden="true" />
          Reintentar
        </button>
      </div>
    )
  } else if (items.length === 0) {
    content = (
      <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
        <p className="text-[15px] font-semibold">{hasFilters ? 'Ningún movimiento coincide' : 'Todavía no hay movimientos'}</p>
        <p className="text-sm text-admin-gray-600">
          {hasFilters ? 'Prueba con otras fechas o quita los filtros.' : 'Las entradas, bajas y ventas aparecerán aquí.'}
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
        <div aria-busy={movements.isPlaceholderData} className={`transition-opacity ${movements.isPlaceholderData ? 'opacity-50' : ''}`}>
          {/* Computador: tabla */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1040px] text-sm">
              <thead>
                <tr>
                  <th className={`${adminThClass} pl-5`}>Fecha</th>
                  <th className={adminThClass}>Producto</th>
                  <th className={adminThClass}>SKU</th>
                  <th className={adminThClass}>Tipo</th>
                  <th className={`${adminThClass} text-right`}>Cantidad</th>
                  <th className={`${adminThClass} text-right`}>Stock result.</th>
                  <th className={adminThClass}>Nota</th>
                  <th className={adminThClass}>Pedido</th>
                  <th className={`${adminThClass} pr-5`}>Usuario</th>
                </tr>
              </thead>
              <tbody>
                {items.map((movement) => (
                  <tr key={movement.id} className="border-t border-admin-row-line hover:bg-admin-gray-50">
                    <td className={`${adminTdClass} whitespace-nowrap pl-5 text-[13px] text-admin-gray-700`}>
                      {formatShortDateTime(movement.createdAtUtc)}
                    </td>
                    <td className={`${adminTdClass} max-w-[220px]`}>
                      <Link
                        to={`/admin/productos/${movement.productId}#variantes`}
                        className="block truncate font-medium text-admin-ink hover:underline"
                      >
                        {movement.productName}
                      </Link>
                      <p className="truncate text-xs text-admin-gray-500">{variantLabel(movement)}</p>
                    </td>
                    <td className={`${adminTdClass} whitespace-nowrap font-mono text-xs text-admin-gray-600`}>
                      <Link
                        to={`?variante=${movement.variantId}`}
                        title="Ver solo esta variante"
                        className="hover:text-admin-ink hover:underline"
                      >
                        {movement.sku}
                      </Link>
                    </td>
                    <td className={adminTdClass}>
                      <MovementTypeBadge type={movement.type} />
                    </td>
                    <td className={`${adminTdClass} text-right`}>
                      <SignedQuantity value={movement.quantity} />
                    </td>
                    <td className={`${adminTdClass} text-right font-medium tabular-nums text-admin-ink`}>{movement.stockAfter}</td>
                    <td className={`${adminTdClass} max-w-[220px] text-[13px] text-admin-gray-600`}>
                      {movement.note ? (
                        <span className="line-clamp-2" title={movement.note}>
                          {movement.note}
                        </span>
                      ) : (
                        <span className="text-admin-gray-400">—</span>
                      )}
                    </td>
                    <td className={`${adminTdClass} text-[13px]`}>
                      <OrderLink orderId={movement.orderId} />
                    </td>
                    <td className={`${adminTdClass} pr-5 text-[13px] text-admin-gray-700`}>
                      <Author movement={movement} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Celular: tarjetas */}
          <ul className="md:hidden">
            {items.map((movement) => (
              <li key={movement.id} className="space-y-2 border-t border-admin-row-line px-4 py-3.5 first:border-t-0">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-admin-ink">{movement.productName}</p>
                    <p className="truncate text-xs text-admin-gray-600">
                      {variantLabel(movement)} · <span className="font-mono">{movement.sku}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <SignedQuantity value={movement.quantity} className="text-base" />
                    <p className="text-[11px] tabular-nums text-admin-gray-500">Queda {movement.stockAfter}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-admin-gray-600">
                  <MovementTypeBadge type={movement.type} />
                  <span>{formatShortDateTime(movement.createdAtUtc)}</span>
                  <span aria-hidden="true">·</span>
                  <Author movement={movement} />
                  {movement.orderId !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        Pedido <OrderLink orderId={movement.orderId} />
                      </span>
                    </>
                  )}
                </div>
                {movement.note && <p className="text-[13px] text-admin-gray-700">{movement.note}</p>}
              </li>
            ))}
          </ul>
        </div>

        <AdminPagination
          currentPage={movements.data.page}
          totalPages={movements.data.totalPages}
          totalItems={movements.data.totalItems}
          pageItemCount={items.length}
          noun={['movimiento', 'movimientos']}
          getPageHref={getPageHref}
        />
      </>
    )
  }

  const totalItems = movements.data?.totalItems

  return (
    <>
      <title>{`Movimientos de stock | Admin ${SITE_NAME}`}</title>

      <AdminPageHeader
        title="Movimientos de stock"
        breadcrumbs={[{ label: 'Inventario', to: '/admin/inventario' }, { label: 'Movimientos' }]}
        description={
          totalItems !== undefined
            ? `${totalItems} ${totalItems === 1 ? 'movimiento' : 'movimientos'}${hasFilters ? ' con estos filtros' : ' registrados'}`
            : 'Entradas, bajas, ajustes, ventas y cancelaciones.'
        }
        actions={
          <Link to="/admin/inventario" className={adminOutlineButtonClass}>
            <Warehouse size={14} strokeWidth={1.75} aria-hidden="true" />
            Ver stock
          </Link>
        }
      />

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <AdminSearchInput
            value={search}
            onChange={(value) => updateParams({ q: value }, true)}
            label="Buscar movimientos"
            placeholder="Buscar por producto o SKU"
            className="flex-[1_1_240px]"
          />
          <div className="flex max-w-full flex-wrap items-center gap-1.5">
            {productId !== null && (
              <FilterChip onRemove={() => updateParams({ producto: null })}>
                Producto: {productName ?? `#${productId}`}
              </FilterChip>
            )}
            {variantId !== null && (
              <FilterChip onRemove={() => updateParams({ variante: null })}>
                Variante: {variantMovement ? `${variantMovement.sku}` : `#${variantId}`}
              </FilterChip>
            )}
            {orderId !== null && (
              <FilterChip onRemove={() => updateParams({ pedido: null })}>Pedido #{orderId}</FilterChip>
            )}
            <AdminMultiSelect
              label="Tipos"
              options={typeOptions}
              value={types}
              onChange={(next) => updateParams({ tipos: next.length > 0 ? next.join(',') : null })}
            />
            <div className="flex items-center gap-1.5">
              <label htmlFor={`${baseId}-from`} className="text-[13px] text-admin-gray-600">
                Desde
              </label>
              <input
                id={`${baseId}-from`}
                type="date"
                value={desde}
                max={hasta || undefined}
                onChange={(e) => updateParams({ desde: e.target.value || null })}
                className={dateInputClass}
              />
              <label htmlFor={`${baseId}-to`} className="text-[13px] text-admin-gray-600">
                hasta
              </label>
              <input
                id={`${baseId}-to`}
                type="date"
                value={hasta}
                min={desde || undefined}
                onChange={(e) => updateParams({ hasta: e.target.value || null })}
                className={dateInputClass}
              />
            </div>
          </div>
        </div>

        {/* Contexto de la variante que se está viendo */}
        {variantId !== null && variantMovement && (
          <p className="text-[13px] text-admin-gray-600">
            Historial de <span className="font-medium text-admin-ink">{variantMovement.productName}</span> ·{' '}
            {variantLabel(variantMovement)}
            {/* El primero de la página 1, sin otros filtros, es el movimiento más reciente */}
            {showCurrentStock && first && (
              <>
                . Stock actual: <span className="font-semibold tabular-nums text-admin-ink">{first.stockAfter}</span>
              </>
            )}
          </p>
        )}

        <section className="overflow-hidden rounded-[14px] border border-admin-line bg-admin-surface">{content}</section>
      </div>
    </>
  )
}

export default AdminInventoryMovementsPage
