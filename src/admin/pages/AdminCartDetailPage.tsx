import { Link, useParams } from 'react-router'
import { CloudOff, Mail, RotateCw } from 'lucide-react'
import { SITE_NAME } from '../../config/site'
import { ApiRequestError } from '../../api/client'
import { useAdminCart } from '../../features/adminCarts/hooks/useAdminCarts'
import { formatColombiaDateTime, formatRelative } from '../../features/adminCarts/formatters'
import type { AdminCartItem } from '../../features/adminCarts/types'
import { formatCOP } from '../../utils/formatters'
import AdminPageHeader from '../components/AdminPageHeader'
import StatusBadge from '../components/StatusBadge'
import { ColorDot } from '../components/ProductVariantsManager'
import { CartTypeBadge, ProductThumb } from '../components/carts/CartParts'
import { adminOutlineButtonClass, adminPanelClass, adminTdClass, adminThClass } from '../adminStyles'

const breadcrumbs = (last: string) => [{ label: 'Carritos', to: '/admin/carritos' }, { label: last }]

function parseId(value: string | undefined): number | null {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : null
}

function Price({ item }: { item: AdminCartItem }) {
  const hasDiscount = item.finalPrice < item.productPrice
  return (
    <span className="flex flex-col items-end tabular-nums">
      <span className="font-medium text-admin-ink">{formatCOP(item.finalPrice)}</span>
      {hasDiscount && (
        <span className="text-xs text-admin-gray-500">
          <s>{formatCOP(item.productPrice)}</s>
          {item.discountPercent ? ` −${item.discountPercent}%` : ''}
        </span>
      )}
    </span>
  )
}

function ItemAlerts({ item }: { item: AdminCartItem }) {
  if (item.isAvailable && !item.exceedsStock) return null
  return (
    <span className="flex flex-wrap gap-1">
      {!item.isAvailable && <StatusBadge tone="danger">No disponible</StatusBadge>}
      {item.exceedsStock && <StatusBadge tone="warning">Supera el stock</StatusBadge>}
    </span>
  )
}

function VariantText({ item }: { item: AdminCartItem }) {
  const text = [item.colorName, item.sizeName].filter(Boolean).join(' · ') || 'Variante única'
  return (
    <span className="flex items-center gap-1.5 text-xs text-admin-gray-600">
      {item.colorName && <ColorDot hex={item.colorHexCode} size="size-3" />}
      <span className="truncate">{text}</span>
    </span>
  )
}

function AdminCartDetailPage() {
  const id = parseId(useParams().id)
  const cart = useAdminCart(id)

  if (id === null || (cart.error instanceof ApiRequestError && cart.error.status === 404)) {
    return (
      <>
        <title>{`Carrito no encontrado | Admin ${SITE_NAME}`}</title>
        <AdminPageHeader title="Carrito no encontrado" breadcrumbs={breadcrumbs('No encontrado')} />
        <p className="text-sm text-admin-gray-600">
          Este carrito ya no existe: pudo convertirse en pedido, vaciarse o expirar.{' '}
          <Link to="/admin/carritos" className="font-medium text-admin-accent hover:underline">
            Volver a carritos
          </Link>
        </p>
      </>
    )
  }

  if (cart.isPending) {
    return (
      <div aria-busy="true" className="space-y-4">
        <div className="h-16 w-72 animate-pulse rounded-lg bg-admin-gray-100" />
        <div className="h-28 animate-pulse rounded-[14px] bg-admin-gray-100" />
        <div className="h-64 animate-pulse rounded-[14px] bg-admin-gray-100" />
      </div>
    )
  }

  if (cart.error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-2 px-6 pb-[60px] pt-14 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-admin-danger-soft text-admin-danger">
          <CloudOff size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p className="mt-1 text-[15px] font-semibold">No pudimos cargar el carrito</p>
        <p className="max-w-[340px] text-sm text-admin-gray-600">{cart.error.message}</p>
        <button type="button" onClick={() => cart.refetch()} className={`${adminOutlineButtonClass} mt-2`}>
          <RotateCw size={14} strokeWidth={1.75} aria-hidden="true" />
          Reintentar
        </button>
      </div>
    )
  }

  const data = cart.data
  const isGuest = data.type === 'Guest'
  const title = isGuest ? `Carrito de invitado #${data.id}` : (data.usuarioNombre ?? data.usuarioEmail ?? `Carrito #${data.id}`)
  const alerts = data.items.filter((item) => !item.isAvailable || item.exceedsStock).length

  return (
    <>
      <title>{`Carrito #${data.id} | Admin ${SITE_NAME}`}</title>

      <AdminPageHeader
        title={title}
        breadcrumbs={breadcrumbs(`#${data.id}`)}
        description={<CartTypeBadge type={data.type} />}
        actions={
          data.usuarioEmail && (
            <a href={`mailto:${data.usuarioEmail}`} className={adminOutlineButtonClass}>
              <Mail size={14} strokeWidth={1.75} aria-hidden="true" />
              Escribir email
            </a>
          )
        }
      />

      {/* Cabecera: cliente y fechas */}
      <section className={`${adminPanelClass} mb-4 grid grid-cols-1 gap-4 px-5 py-4 sm:grid-cols-2 lg:grid-cols-4`}>
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-admin-gray-500">Cliente</p>
          {isGuest ? (
            <p className="mt-1 text-sm text-admin-gray-600">Invitado sin cuenta</p>
          ) : (
            <>
              <p className="mt-1 truncate text-sm font-medium text-admin-ink">{data.usuarioNombre ?? 'Sin nombre'}</p>
              <p className="truncate text-xs text-admin-gray-600">{data.usuarioEmail}</p>
            </>
          )}
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-admin-gray-500">Contenido</p>
          <p className="mt-1 text-sm text-admin-ink">
            {data.itemsCount} {data.itemsCount === 1 ? 'producto' : 'productos'} · {data.units}{' '}
            {data.units === 1 ? 'unidad' : 'unidades'}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-admin-gray-500">Última actividad</p>
          <p className="mt-1 text-sm text-admin-ink">{formatRelative(data.updatedAtUtc)}</p>
          <p className="text-xs text-admin-gray-600">{formatColombiaDateTime(data.updatedAtUtc)}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-admin-gray-500">Creado</p>
          <p className="mt-1 text-sm text-admin-ink">{formatColombiaDateTime(data.createdAtUtc)}</p>
        </div>
      </section>

      {alerts > 0 && (
        <p className="mb-4 rounded-[12px] border border-admin-warning-line bg-admin-warning-soft px-4 py-2.5 text-sm text-admin-warning-ink">
          {alerts === 1 ? '1 producto no se podrá comprar' : `${alerts} productos no se podrán comprar`} tal como está en el
          carrito.
        </p>
      )}

      {/* Items */}
      <section className={`${adminPanelClass} overflow-hidden`}>
        {data.items.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-admin-gray-600">Este carrito está vacío.</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-sm">
                <thead>
                  <tr>
                    <th className={`${adminThClass} pl-5`}>Producto</th>
                    <th className={adminThClass}>SKU</th>
                    <th className={`${adminThClass} text-right`}>Precio</th>
                    <th className={`${adminThClass} text-right`}>Cantidad</th>
                    <th className={`${adminThClass} text-right`}>Subtotal</th>
                    <th className={`${adminThClass} text-right`}>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id} className="border-t border-admin-row-line">
                      <td className={`${adminTdClass} pl-5`}>
                        <span className="flex items-center gap-3">
                          <ProductThumb url={item.productImageUrl} />
                          <span className="min-w-0 space-y-1">
                            <Link
                              to={`/admin/productos/${item.productId}#variantes`}
                              className="block max-w-[280px] truncate font-medium text-admin-ink hover:underline"
                            >
                              {item.productName}
                            </Link>
                            <VariantText item={item} />
                            <ItemAlerts item={item} />
                          </span>
                        </span>
                      </td>
                      <td className={`${adminTdClass} whitespace-nowrap font-mono text-xs text-admin-gray-600`}>{item.sku ?? '—'}</td>
                      <td className={`${adminTdClass} text-right`}>
                        <Price item={item} />
                      </td>
                      <td className={`${adminTdClass} text-right tabular-nums`}>{item.quantity}</td>
                      <td className={`${adminTdClass} text-right font-semibold tabular-nums`}>{formatCOP(item.subtotal)}</td>
                      <td
                        className={`${adminTdClass} text-right font-semibold tabular-nums ${item.exceedsStock ? 'text-admin-danger' : 'text-admin-ink'}`}
                      >
                        {item.currentStock}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="md:hidden">
              {data.items.map((item) => (
                <li key={item.id} className="flex gap-3 border-t border-admin-row-line px-4 py-3.5 first:border-t-0">
                  <ProductThumb url={item.productImageUrl} size="size-14" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <Link to={`/admin/productos/${item.productId}#variantes`} className="block truncate text-sm font-medium">
                      {item.productName}
                    </Link>
                    <VariantText item={item} />
                    {item.sku && <p className="truncate font-mono text-[11px] text-admin-gray-500">{item.sku}</p>}
                    <p className="text-xs text-admin-gray-600">
                      {item.quantity} × {formatCOP(item.finalPrice)} ={' '}
                      <span className="font-semibold text-admin-ink">{formatCOP(item.subtotal)}</span>
                    </p>
                    <p className={`text-xs ${item.exceedsStock ? 'text-admin-danger' : 'text-admin-gray-600'}`}>
                      Stock actual: {item.currentStock}
                    </p>
                    <ItemAlerts item={item} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="flex items-baseline justify-between gap-3 border-t border-admin-line px-5 py-4">
          <span className="text-sm font-medium text-admin-gray-600">Total (precios actuales)</span>
          <span className="text-lg font-semibold tabular-nums text-admin-ink">{formatCOP(data.total)}</span>
        </div>
      </section>
    </>
  )
}

export default AdminCartDetailPage
