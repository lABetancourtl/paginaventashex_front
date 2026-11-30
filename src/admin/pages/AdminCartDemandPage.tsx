import { Link, useLocation, useSearchParams } from 'react-router'
import { CloudOff, History, RotateCw, Warehouse } from 'lucide-react'
import { SITE_NAME } from '../../config/site'
import { useCartDemand } from '../../features/adminCarts/hooks/useAdminCarts'
import type { CartDemandItem } from '../../features/adminCarts/types'
import { LOW_STOCK } from '../../features/inventory/movementTypes'
import AdminPageHeader from '../components/AdminPageHeader'
import AdminPagination from '../components/AdminPagination'
import AdminActionMenu from '../components/AdminActionMenu'
import AdminSearchInput from '../components/inventory/AdminSearchInput'
import StatusBadge from '../components/StatusBadge'
import { CartSectionTabs, ProductThumb } from '../components/carts/CartParts'
import { adminOutlineButtonClass, adminTdClass, adminThClass } from '../adminStyles'

type Level = 'shortage' | 'tight' | 'ok'

// Rojo: el stock no alcanza. Ámbar: alcanza, pero quedarían LOW_STOCK unidades o menos
function demandLevel(item: CartDemandItem): Level {
  if (item.shortage > 0) return 'shortage'
  if (item.currentStock - item.unitsInCarts <= LOW_STOCK) return 'tight'
  return 'ok'
}

const rowTone: Record<Level, string> = {
  shortage: 'bg-admin-danger-soft/60',
  tight: 'bg-admin-warning-soft/60',
  ok: '',
}

const pillClass = 'flex h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[9px] border px-3 text-[13px] font-medium transition-colors'
const pillOn = 'border-admin-ink bg-admin-ink text-admin-on-ink'
const pillOff = 'border-admin-gray-200 bg-admin-surface text-admin-gray-700 hover:border-admin-gray-300'

function parsePositive(value: string | null): number | null {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : null
}

function variantText(item: CartDemandItem): string {
  return [item.colorName, item.sizeName].filter(Boolean).join(' · ') || 'Variante única'
}

// Para registrar una entrada o un ajuste se va al inventario, filtrado por el SKU
function rowActions(item: CartDemandItem) {
  return (
    <AdminActionMenu
      label={`Acciones de ${item.sku}`}
      items={[
        { label: 'Ver en inventario', icon: Warehouse, to: `/admin/inventario?q=${encodeURIComponent(item.sku)}` },
        { label: 'Ver historial', icon: History, to: `/admin/inventario/movimientos?variante=${item.variantId}` },
      ]}
    />
  )
}

function ShortageValue({ item }: { item: CartDemandItem }) {
  if (item.shortage <= 0) return <span className="text-admin-gray-400">—</span>
  return <span className="font-semibold tabular-nums text-admin-danger">{item.shortage}</span>
}

function AdminCartDemandPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { pathname } = useLocation()

  const search = searchParams.get('q') ?? ''
  const onlyShortage = searchParams.get('faltante') === '1'
  const page = parsePositive(searchParams.get('page')) ?? 1

  const demand = useCartDemand({ search: search || undefined, onlyShortage, page })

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

  const hasFilters = search !== '' || onlyShortage
  const items = demand.data?.items ?? []

  let content
  if (demand.isPending) {
    content = (
      <div className="space-y-px" aria-busy="true">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-[62px] animate-pulse border-t border-admin-row-line bg-admin-gray-50 first:border-t-0" />
        ))}
      </div>
    )
  } else if (demand.error) {
    content = (
      <div role="alert" className="flex flex-col items-center gap-2 px-6 pb-[60px] pt-14 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-admin-danger-soft text-admin-danger">
          <CloudOff size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p className="mt-1 text-[15px] font-semibold">No pudimos cargar la demanda</p>
        <p className="max-w-[340px] text-sm text-admin-gray-600">{demand.error.message}</p>
        <button type="button" onClick={() => demand.refetch()} className={`${adminOutlineButtonClass} mt-2`}>
          <RotateCw size={14} strokeWidth={1.75} aria-hidden="true" />
          Reintentar
        </button>
      </div>
    )
  } else if (items.length === 0) {
    content = (
      <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
        <p className="text-[15px] font-semibold">
          {onlyShortage && !search ? 'Ninguna variante tiene faltante' : hasFilters ? 'Ninguna variante coincide' : 'No hay productos en carritos'}
        </p>
        <p className="text-sm text-admin-gray-600">
          {onlyShortage && !search
            ? 'El stock actual alcanza para todo lo que hay en los carritos.'
            : hasFilters
              ? 'Prueba con otra palabra o quita los filtros.'
              : 'Cuando los clientes agreguen productos a su bolsa los verás aquí.'}
        </p>
      </div>
    )
  } else {
    content = (
      <>
        <div aria-busy={demand.isPlaceholderData} className={`transition-opacity ${demand.isPlaceholderData ? 'opacity-50' : ''}`}>
          {/* Computador: tabla */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[880px] text-sm">
              <thead>
                <tr>
                  <th className={`${adminThClass} pl-5`}>Producto</th>
                  <th className={adminThClass}>SKU</th>
                  <th className={`${adminThClass} text-right`}>En carritos</th>
                  <th className={`${adminThClass} text-right`}>Stock actual</th>
                  <th className={`${adminThClass} text-right`}>Faltante</th>
                  <th className={adminThClass}>
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const level = demandLevel(item)
                  return (
                    <tr key={item.variantId} className={`border-t border-admin-row-line ${rowTone[level]}`}>
                      <td className={`${adminTdClass} pl-5`}>
                        <span className="flex items-center gap-3">
                          <ProductThumb url={item.productImageUrl} />
                          <span className="min-w-0">
                            <Link
                              to={`/admin/productos/${item.productId}#variantes`}
                              className={`block max-w-[300px] truncate font-medium hover:underline ${item.isActive ? 'text-admin-ink' : 'text-admin-gray-500'}`}
                            >
                              {item.productName}
                            </Link>
                            <span className="flex items-center gap-2 text-xs text-admin-gray-600">
                              {variantText(item)}
                              {!item.isActive && <StatusBadge tone="neutral">Inactiva</StatusBadge>}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className={`${adminTdClass} whitespace-nowrap font-mono text-xs text-admin-gray-600`}>{item.sku}</td>
                      <td className={`${adminTdClass} text-right`}>
                        <span className="block font-semibold tabular-nums text-admin-ink">{item.unitsInCarts}</span>
                        <span className="block text-xs text-admin-gray-500">
                          en {item.cartsCount} {item.cartsCount === 1 ? 'carrito' : 'carritos'}
                        </span>
                      </td>
                      <td
                        className={`${adminTdClass} text-right font-semibold tabular-nums ${
                          level === 'shortage' ? 'text-admin-danger' : level === 'tight' ? 'text-admin-warning-ink' : 'text-admin-ink'
                        }`}
                      >
                        {item.currentStock}
                      </td>
                      <td className={`${adminTdClass} text-right`}>
                        <ShortageValue item={item} />
                      </td>
                      <td className="py-3.5 pl-2 pr-4">
                        <div className="flex justify-end">{rowActions(item)}</div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Celular: tarjetas */}
          <ul className="md:hidden">
            {items.map((item) => {
              const level = demandLevel(item)
              return (
                <li key={item.variantId} className={`flex gap-3 border-t border-admin-row-line px-4 py-3.5 first:border-t-0 ${rowTone[level]}`}>
                  <ProductThumb url={item.productImageUrl} size="size-12" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-sm font-medium">{item.productName}</p>
                    <p className="flex items-center gap-2 text-xs text-admin-gray-600">
                      {variantText(item)}
                      {!item.isActive && <StatusBadge tone="neutral">Inactiva</StatusBadge>}
                    </p>
                    <p className="truncate font-mono text-[11px] text-admin-gray-500">{item.sku}</p>
                    <p className="text-xs text-admin-gray-700">
                      <span className="font-semibold tabular-nums">{item.unitsInCarts}</span> en {item.cartsCount}{' '}
                      {item.cartsCount === 1 ? 'carrito' : 'carritos'} · stock{' '}
                      <span className="font-semibold tabular-nums">{item.currentStock}</span>
                      {item.shortage > 0 && (
                        <>
                          {' '}
                          · faltan <span className="font-semibold tabular-nums text-admin-danger">{item.shortage}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="shrink-0">{rowActions(item)}</div>
                </li>
              )
            })}
          </ul>
        </div>

        <AdminPagination
          currentPage={demand.data.page}
          totalPages={demand.data.totalPages}
          totalItems={demand.data.totalItems}
          pageItemCount={items.length}
          noun={['variante', 'variantes']}
          getPageHref={getPageHref}
        />
      </>
    )
  }

  return (
    <>
      <title>{`Demanda vs. stock | Admin ${SITE_NAME}`}</title>

      <AdminPageHeader title="Carritos" description="Variantes en carritos frente a su stock, para anticipar quiebres y reponer a tiempo." />

      <CartSectionTabs />

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <AdminSearchInput
            value={search}
            onChange={(value) => updateParams({ q: value }, true)}
            label="Buscar variantes"
            placeholder="Buscar por producto o SKU"
            className="flex-[1_1_260px]"
          />
          <button
            type="button"
            aria-pressed={onlyShortage}
            onClick={() => updateParams({ faltante: onlyShortage ? null : '1' })}
            className={`${pillClass} ${onlyShortage ? pillOn : pillOff}`}
          >
            <span aria-hidden="true" className="size-[7px] rounded-full bg-admin-danger" />
            Solo con faltante
          </button>
        </div>

        <section className="overflow-hidden rounded-[14px] border border-admin-line bg-admin-surface">{content}</section>

        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-admin-gray-600">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-sm bg-admin-danger-soft ring-1 ring-admin-danger-line" />
            El stock no alcanza para lo que hay en carritos
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-sm bg-admin-warning-soft ring-1 ring-admin-warning-line" />
            Alcanza, pero quedarían {LOW_STOCK} unidades o menos
          </span>
        </p>
      </div>
    </>
  )
}

export default AdminCartDemandPage
