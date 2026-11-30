import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import {
  ClipboardCheck,
  ClipboardList,
  CloudOff,
  History,
  Minus,
  Package,
  Plus,
  RotateCw,
} from 'lucide-react'
import { SITE_NAME } from '../../config/site'
import { useAdminCategoryTree } from '../../features/catalog/hooks/useAdminCategoryTree'
import { useInventoryVariants } from '../../features/inventory/hooks/useInventory'
import { formatShortDateTime, LOW_STOCK } from '../../features/inventory/movementTypes'
import type { InventoryVariant } from '../../features/inventory/types'
import AdminPageHeader from '../components/AdminPageHeader'
import AdminPagination from '../components/AdminPagination'
import AdminActionMenu from '../components/AdminActionMenu'
import StatusBadge from '../components/StatusBadge'
import { ColorDot } from '../components/ProductVariantsManager'
import AdminSearchInput from '../components/inventory/AdminSearchInput'
import CategoryMultiSelect from '../components/CategoryMultiSelect'
import { expandCategoryIds, parseCategoryIds } from '../categoryFilter'
import { FilterChip, StockValue } from '../components/inventory/InventoryParts'
import StockQuickDialog from '../components/inventory/StockQuickDialog'
import type { QuickMode } from '../components/inventory/StockQuickDialog'
import StockAdjustDialog from '../components/inventory/StockAdjustDialog'
import BulkMovementDialog from '../components/inventory/BulkMovementDialog'
import {
  adminIconButtonClass,
  adminOutlineButtonClass,
  adminSolidButtonClass,
  adminTdClass,
  adminThClass,
} from '../adminStyles'

type StatusFilter = 'todas' | 'activas' | 'inactivas'
type StockFilter = 'agotados' | 'poco' | null

const statusFilters: { value: StatusFilter; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'activas', label: 'Activas' },
  { value: 'inactivas', label: 'Inactivas' },
]

const stockFilters: { value: Exclude<StockFilter, null>; label: string; dot: string }[] = [
  { value: 'agotados', label: 'Agotados', dot: 'bg-admin-danger' },
  { value: 'poco', label: 'Poco stock', dot: 'bg-admin-amber' },
]

const pillClass = 'flex h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[9px] border px-3 text-[13px] font-medium transition-colors'
const pillOn = 'border-admin-ink bg-admin-ink text-admin-on-ink'
const pillOff = 'border-admin-gray-200 bg-admin-surface text-admin-gray-700 hover:border-admin-gray-300'

function parsePositive(value: string | null): number | null {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : null
}

function VariantStatus({ variant }: { variant: InventoryVariant }) {
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <StatusBadge tone={variant.isActive ? 'success' : 'neutral'}>{variant.isActive ? 'Activa' : 'Inactiva'}</StatusBadge>
      {!variant.productIsActive && <span className="text-[11px] text-admin-gray-500">Producto oculto</span>}
    </span>
  )
}

function AdminInventoryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { pathname } = useLocation()

  // ─── Filtros leídos de la URL ─────────────────────────────
  const search = searchParams.get('q') ?? ''
  const categoryIds = parseCategoryIds(searchParams.get('categorias'))
  const estado = searchParams.get('estado')
  const status: StatusFilter = estado === 'activas' || estado === 'inactivas' ? estado : 'todas'
  const stockParam = searchParams.get('stock')
  const stockFilter: StockFilter = stockParam === 'agotados' || stockParam === 'poco' ? stockParam : null
  const productId = parsePositive(searchParams.get('producto'))
  const page = parsePositive(searchParams.get('page')) ?? 1

  const categories = useAdminCategoryTree()
  const canSearch = categoryIds.length === 0 || categories.data !== undefined

  const inventory = useInventoryVariants(
    {
      search: search || undefined,
      categoryIds: categoryIds.length > 0 && categories.data ? expandCategoryIds(categories.data, categoryIds) : undefined,
      productId: productId ?? undefined,
      isActive: status === 'todas' ? undefined : status === 'activas',
      outOfStock: stockFilter === 'agotados' ? true : undefined,
      maxStock: stockFilter === 'poco' ? LOW_STOCK : undefined,
      page,
    },
    canSearch,
  )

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

  const hasFilters = search !== '' || categoryIds.length > 0 || status !== 'todas' || stockFilter !== null || productId !== null
  const clearFilters = () => updateParams({ q: null, categorias: null, estado: null, stock: null, producto: null })

  // ─── Selección para el movimiento masivo (se mantiene entre páginas) ─
  const [selected, setSelected] = useState<Map<number, InventoryVariant>>(new Map())
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkVariants, setBulkVariants] = useState<InventoryVariant[]>([])

  const toggleSelected = (variant: InventoryVariant) =>
    setSelected((prev) => {
      const next = new Map(prev)
      if (next.has(variant.variantId)) next.delete(variant.variantId)
      else next.set(variant.variantId, variant)
      return next
    })

  const items = inventory.data?.items ?? []
  const allOnPageSelected = items.length > 0 && items.every((item) => selected.has(item.variantId))
  const someOnPageSelected = items.some((item) => selected.has(item.variantId))

  const togglePage = () =>
    setSelected((prev) => {
      const next = new Map(prev)
      if (allOnPageSelected) items.forEach((item) => next.delete(item.variantId))
      else items.forEach((item) => next.set(item.variantId, item))
      return next
    })

  const openBulk = (variants: InventoryVariant[]) => {
    setBulkVariants(variants)
    setBulkOpen(true)
  }

  const handleBulkDone = () => {
    setBulkOpen(false)
    setSelected(new Map())
  }

  // ─── Diálogos de una fila: se leen con el stock más reciente de la tabla ─
  const [quick, setQuick] = useState<{ mode: QuickMode; variantId: number } | null>(null)
  const [adjustId, setAdjustId] = useState<number | null>(null)
  const [snapshot, setSnapshot] = useState<InventoryVariant | null>(null)
  const live = (id: number | null) =>
    id === null ? null : (items.find((item) => item.variantId === id) ?? (snapshot?.variantId === id ? snapshot : null))

  const openQuick = (mode: QuickMode, variant: InventoryVariant) => {
    setSnapshot(variant)
    setQuick({ mode, variantId: variant.variantId })
  }
  const openAdjust = (variant: InventoryVariant) => {
    setSnapshot(variant)
    setAdjustId(variant.variantId)
  }

  const quickVariant = quick ? live(quick.variantId) : null
  const adjustVariant = live(adjustId)

  const historyHref = (variant: InventoryVariant) => `/admin/inventario/movimientos?variante=${variant.variantId}`

  const rowActions = (variant: InventoryVariant) => (
    <div className="flex items-center justify-end gap-0.5">
      <button
        type="button"
        onClick={() => openQuick('in', variant)}
        aria-label={`Entrada de ${variant.sku}`}
        title="Entrada"
        className={`${adminIconButtonClass} hover:text-admin-green-ink`}
      >
        <Plus size={16} strokeWidth={2} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => openQuick('out', variant)}
        disabled={variant.stock <= 0}
        aria-label={`Baja de ${variant.sku}`}
        title="Baja"
        className={`${adminIconButtonClass} hover:text-admin-danger`}
      >
        <Minus size={16} strokeWidth={2} aria-hidden="true" />
      </button>
      <AdminActionMenu
        label={`Más acciones de ${variant.sku}`}
        items={[
          { label: 'Ajustar por conteo', icon: ClipboardCheck, onClick: () => openAdjust(variant) },
          { label: 'Ver historial', icon: History, to: historyHref(variant) },
          'separator',
          { label: 'Abrir producto', icon: Package, to: `/admin/productos/${variant.productId}#variantes` },
        ]}
      />
    </div>
  )

  const productName = productId !== null ? items.find((item) => item.productId === productId)?.productName : undefined

  // ─── Contenido según el estado ────────────────────────────
  let content
  if (inventory.isPending) {
    content = (
      <div className="space-y-px" aria-busy="true">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-[58px] animate-pulse border-t border-admin-row-line bg-admin-gray-50 first:border-t-0" />
        ))}
      </div>
    )
  } else if (inventory.error) {
    content = (
      <div role="alert" className="flex flex-col items-center gap-2 px-6 pb-[60px] pt-14 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-admin-danger-soft text-admin-danger">
          <CloudOff size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p className="mt-1 text-[15px] font-semibold">No pudimos cargar el inventario</p>
        <p className="max-w-[340px] text-sm text-admin-gray-600">{inventory.error.message}</p>
        <button type="button" onClick={() => inventory.refetch()} className={`${adminOutlineButtonClass} mt-2`}>
          <RotateCw size={14} strokeWidth={1.75} aria-hidden="true" />
          Reintentar
        </button>
      </div>
    )
  } else if (items.length === 0) {
    content = (
      <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
        <p className="text-[15px] font-semibold">{hasFilters ? 'Ninguna variante coincide' : 'Todavía no hay variantes'}</p>
        <p className="text-sm text-admin-gray-600">
          {hasFilters ? 'Prueba con otra palabra o quita los filtros.' : 'Crea productos para ver aquí su stock.'}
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
        <div aria-busy={inventory.isPlaceholderData} className={`transition-opacity ${inventory.isPlaceholderData ? 'opacity-50' : ''}`}>
          {/* Computador: tabla */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[960px] text-sm">
              <thead>
                <tr>
                  <th className="w-10 py-3 pl-5 pr-0">
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = someOnPageSelected && !allOnPageSelected
                      }}
                      onChange={togglePage}
                      aria-label="Seleccionar las variantes de esta página"
                      className="size-4 cursor-pointer accent-admin-ink"
                    />
                  </th>
                  <th className={adminThClass}>Producto</th>
                  <th className={adminThClass}>Categoría</th>
                  <th className={adminThClass}>Talla</th>
                  <th className={adminThClass}>Color</th>
                  <th className={adminThClass}>SKU</th>
                  <th className={adminThClass}>Stock</th>
                  <th className={adminThClass}>Estado</th>
                  <th className={adminThClass}>Último movimiento</th>
                  <th className={adminThClass}>
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((variant) => {
                  const isSelected = selected.has(variant.variantId)
                  return (
                    <tr
                      key={variant.variantId}
                      className={`border-t border-admin-row-line transition-colors ${isSelected ? 'bg-admin-selected' : 'hover:bg-admin-gray-50'}`}
                    >
                      <td className="py-3.5 pl-5 pr-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelected(variant)}
                          aria-label={`Seleccionar ${variant.sku}`}
                          className="size-4 cursor-pointer accent-admin-ink"
                        />
                      </td>
                      <td className={`${adminTdClass} max-w-[240px]`}>
                        <Link
                          to={`/admin/productos/${variant.productId}#variantes`}
                          className={`block truncate font-medium hover:underline ${variant.isActive ? 'text-admin-ink' : 'text-admin-gray-500'}`}
                        >
                          {variant.productName}
                        </Link>
                      </td>
                      <td className={`${adminTdClass} max-w-[160px] truncate text-[13px] text-admin-gray-600`}>{variant.categoryName}</td>
                      <td className={`${adminTdClass} text-[13px] text-admin-gray-700`}>{variant.sizeName ?? '—'}</td>
                      <td className={adminTdClass}>
                        {variant.colorName ? (
                          <span className="flex items-center gap-2 text-[13px] text-admin-gray-700">
                            <ColorDot hex={variant.colorHexCode} size="size-4" />
                            <span className="truncate">{variant.colorName}</span>
                          </span>
                        ) : (
                          <span className="text-[13px] text-admin-gray-400">—</span>
                        )}
                      </td>
                      <td className={`${adminTdClass} whitespace-nowrap font-mono text-xs text-admin-gray-600`}>{variant.sku}</td>
                      <td className={adminTdClass}>
                        <StockValue variant={variant} />
                      </td>
                      <td className={adminTdClass}>
                        <VariantStatus variant={variant} />
                      </td>
                      <td className={`${adminTdClass} whitespace-nowrap text-[13px] text-admin-gray-600`}>
                        {variant.lastMovementAtUtc ? (
                          <Link to={historyHref(variant)} className="hover:text-admin-ink hover:underline">
                            {formatShortDateTime(variant.lastMovementAtUtc)}
                          </Link>
                        ) : (
                          <span className="text-admin-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 pl-2 pr-4">{rowActions(variant)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Celular: tarjetas */}
          <ul className="md:hidden">
            {items.map((variant) => {
              const isSelected = selected.has(variant.variantId)
              return (
                <li
                  key={variant.variantId}
                  className={`flex gap-3 border-t border-admin-row-line px-4 py-3.5 first:border-t-0 ${isSelected ? 'bg-admin-selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelected(variant)}
                    aria-label={`Seleccionar ${variant.sku}`}
                    className="mt-1 size-4 shrink-0 cursor-pointer accent-admin-ink"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div>
                      <p className={`truncate text-sm font-medium ${variant.isActive ? 'text-admin-ink' : 'text-admin-gray-500'}`}>
                        {variant.productName}
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-admin-gray-600">
                        {variant.colorName && <ColorDot hex={variant.colorHexCode} size="size-3" />}
                        <span className="truncate">
                          {[variant.colorName, variant.sizeName].filter(Boolean).join(' · ') || 'Variante única'}
                        </span>
                      </p>
                      <p className="truncate font-mono text-[11px] text-admin-gray-500">{variant.sku}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StockValue variant={variant} />
                      {!variant.isActive && <StatusBadge tone="neutral">Inactiva</StatusBadge>}
                    </div>
                  </div>
                  <div className="shrink-0">{rowActions(variant)}</div>
                </li>
              )
            })}
          </ul>
        </div>

        <AdminPagination
          currentPage={inventory.data.page}
          totalPages={inventory.data.totalPages}
          totalItems={inventory.data.totalItems}
          pageItemCount={items.length}
          noun={['variante', 'variantes']}
          getPageHref={getPageHref}
        />
      </>
    )
  }

  const totalItems = inventory.data?.totalItems

  return (
    <>
      <title>{`Inventario | Admin ${SITE_NAME}`}</title>

      <AdminPageHeader
        title="Inventario"
        description={
          totalItems !== undefined
            ? `${totalItems} ${totalItems === 1 ? 'variante' : 'variantes'}${hasFilters ? ' con estos filtros' : ' en total'}`
            : 'El stock de todas las variantes en un solo lugar.'
        }
        actions={
          <>
            <Link to="/admin/inventario/movimientos" className={adminOutlineButtonClass}>
              <History size={14} strokeWidth={1.75} aria-hidden="true" />
              Movimientos
            </Link>
            <button type="button" onClick={() => openBulk([])} className={adminSolidButtonClass}>
              <ClipboardList size={15} strokeWidth={1.75} aria-hidden="true" />
              Registrar movimiento
            </button>
          </>
        }
      />

      <div className="flex flex-col gap-4">
        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <AdminSearchInput
            value={search}
            onChange={(value) => updateParams({ q: value }, true)}
            label="Buscar variantes"
            placeholder="Buscar por producto o SKU"
            className="flex-[1_1_260px]"
          />
          <div className="flex max-w-full gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
            {productId !== null && (
              <FilterChip onRemove={() => updateParams({ producto: null })}>
                Producto: {productName ?? `#${productId}`}
              </FilterChip>
            )}
            <CategoryMultiSelect
              tree={categories.data ?? []}
              value={categoryIds}
              onChange={(ids) => updateParams({ categorias: ids.length > 0 ? ids.join(',') : null })}
            />
            {stockFilters.map(({ value, label, dot }) => {
              const isOn = stockFilter === value
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isOn}
                  onClick={() => updateParams({ stock: isOn ? null : value })}
                  className={`${pillClass} ${isOn ? pillOn : pillOff}`}
                >
                  <span aria-hidden="true" className={`size-[7px] rounded-full ${dot}`} />
                  {label}
                </button>
              )
            })}
            <div role="radiogroup" aria-label="Estado de las variantes" className="flex gap-1.5">
              {statusFilters.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={status === value}
                  onClick={() => updateParams({ estado: value === 'todas' ? null : value })}
                  className={`${pillClass} ${status === value ? pillOn : pillOff}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Barra de selección */}
        {selected.size > 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-admin-accent-line bg-admin-accent-soft px-4 py-2.5">
            <p className="text-sm font-medium text-admin-ink">
              {selected.size} {selected.size === 1 ? 'variante seleccionada' : 'variantes seleccionadas'}
            </p>
            <div className="flex-1" />
            <button type="button" onClick={() => setSelected(new Map())} className={adminOutlineButtonClass}>
              Quitar selección
            </button>
            <button type="button" onClick={() => openBulk([...selected.values()])} className={adminSolidButtonClass}>
              <ClipboardList size={15} strokeWidth={1.75} aria-hidden="true" />
              Registrar movimiento
            </button>
          </div>
        )}

        <section className="overflow-hidden rounded-[14px] border border-admin-line bg-admin-surface">{content}</section>
      </div>

      <StockQuickDialog
        state={quick && quickVariant ? { mode: quick.mode, variant: quickVariant } : null}
        onClose={() => setQuick(null)}
      />
      <StockAdjustDialog variant={adjustVariant} onClose={() => setAdjustId(null)} />
      <BulkMovementDialog
        open={bulkOpen}
        initialVariants={bulkVariants}
        onClose={() => setBulkOpen(false)}
        onDone={handleBulkDone}
      />
    </>
  )
}

export default AdminInventoryPage
