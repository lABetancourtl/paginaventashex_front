import { Link, useParams } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import AccountSectionHeader from '../features/account/components/AccountSectionHeader'
import { accountCardClass } from '../features/account/accountStyles'
import { AccountDetailsSkeleton } from '../features/account/components/AccountSkeletons'
import { useNow, useOrder } from '../features/orders/hooks/useOrders'
import { ORDER_STATUS_DESCRIPTIONS, canCompletePayment, countUnits, formatDeadline } from '../features/orders/orderStatus'
import OrderStatusBadge from '../features/orders/components/OrderStatusBadge'
import OrderProgress from '../features/orders/components/OrderProgress'
import OrderItemImage from '../features/orders/components/OrderItemImage'
import CompletePaymentButton from '../features/orders/components/CompletePaymentButton'
import { useFreeShippingThreshold } from '../features/shipping/hooks/useShipping'
import { shippingLabelFor } from '../features/checkout/usePayInWompi'
import type { Order } from '../features/orders/types'
import { formatCOP, formatDateTime } from '../utils/formatters'

const sectionTitleClass = 'mb-3 text-xs font-bold uppercase tracking-wider text-ink-muted'

function OrderItems({ order }: { order: Order }) {
  return (
    <ul className="divide-y divide-card-line">
      {order.items.map((item) => {
        const variant = [item.colorName, item.sizeName].filter(Boolean).join(' · ')
        const hasDiscount = item.basePrice > item.productPrice
        return (
          <li key={item.id} className="flex gap-3.5 py-4 first:pt-0 last:pb-0">
            <OrderItemImage url={item.productImageUrl} className="w-16" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="line-clamp-2 text-sm font-semibold">{item.productName}</p>
              {variant && <p className="text-xs text-ink-muted">{variant}</p>}
              <p className="text-xs text-ink-muted">Cantidad: {item.quantity}</p>
            </div>
            <div className="text-right text-sm">
              {hasDiscount && (
                <p className="text-xs text-ink-muted line-through">{formatCOP(item.basePrice * item.quantity)}</p>
              )}
              <p className="font-semibold">{formatCOP(item.subtotal)}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function OrderDetailPage() {
  const { id } = useParams()
  const orderId = Number(id)
  const { data: order, isPending, error } = useOrder(orderId)
  const threshold = useFreeShippingThreshold()
  const now = useNow()

  const header = (
    <AccountSectionHeader
      title={order ? `Pedido #${order.id}` : 'Pedido'}
      action={
        <Link
          to="/cuenta/pedidos"
          className="inline-flex items-center gap-1.5 text-[0.6875rem] font-bold uppercase tracking-wider text-footer hover:opacity-75"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Mis pedidos
        </Link>
      }
    />
  )

  if (!Number.isInteger(orderId) || orderId <= 0 || error) {
    return (
      <section>
        {header}
        <p className={`${accountCardClass} text-center text-ink-muted`}>No encontramos este pedido.</p>
      </section>
    )
  }

  if (isPending) return <AccountDetailsSkeleton label="Cargando tu pedido" />

  const payable = canCompletePayment(order, now)
  const isPaid = order.status === 'Confirmado' || order.status === 'Enviado' || order.status === 'Entregado'
  const units = countUnits(order)
  const subtotal = order.items.reduce((sum, item) => sum + item.subtotal, 0)

  return (
    <section>
      {header}

      <div className="space-y-4">
        {/* Estado */}
        <div className={accountCardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-ink-muted">Realizado el {formatDateTime(order.createdAtUtc)}</p>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-3 text-sm">
            {order.status === 'PendientePago' && !payable
              ? 'Se terminó el tiempo para pagar este pedido; se cancelará y los productos volverán a estar disponibles.'
              : ORDER_STATUS_DESCRIPTIONS[order.status]}
          </p>
          {order.status === 'Cancelado' && order.refundStatus === 'Pending' && (
            <p className="mt-1 text-sm text-ink-muted">Te devolveremos el dinero que pagaste.</p>
          )}
          {isPaid && (
            <div className="mt-6">
              <OrderProgress status={order.status} />
            </div>
          )}
          {payable && order.paymentDeadlineUtc && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-info-soft px-4 py-3">
              <p className="text-sm">
                Tienes hasta las <strong>{formatDeadline(order.paymentDeadlineUtc)}</strong> para pagar.
              </p>
              <CompletePaymentButton order={order} />
            </div>
          )}
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* Productos */}
          <div className={accountCardClass}>
            <h3 className={sectionTitleClass}>
              Productos ({units} {units === 1 ? 'unidad' : 'unidades'})
            </h3>
            <OrderItems order={order} />
          </div>

          <div className="space-y-4">
            {/* Totales */}
            <div className={accountCardClass}>
              <h3 className={sectionTitleClass}>Resumen</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Subtotal</dt>
                  <dd>{formatCOP(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Envío</dt>
                  <dd>{shippingLabelFor(order.total, threshold)}</dd>
                </div>
                <div className="flex justify-between border-t border-card-line pt-2 text-base font-bold">
                  <dt>Total</dt>
                  <dd>{formatCOP(order.total)}</dd>
                </div>
              </dl>
            </div>

            {/* Entrega */}
            <div className={accountCardClass}>
              <h3 className={sectionTitleClass}>Entrega</h3>
              <address className="space-y-0.5 text-sm not-italic">
                <p className="font-semibold">{order.nombreQuienRecibe}</p>
                <p>{order.direccionTexto}</p>
                {order.informacionAdicional && <p>{order.informacionAdicional}</p>}
                {order.barrio && <p>{order.barrio}</p>}
                <p className="text-ink-muted">
                  {order.municipioNombre}, {order.departamentoNombre}
                </p>
                {order.compradorTelefono && <p className="text-ink-muted">Tel. {order.compradorTelefono}</p>}
              </address>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default OrderDetailPage
