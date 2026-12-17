import { Link } from 'react-router'
import { ChevronRight, Package } from 'lucide-react'
import AccountSectionHeader from '../features/account/components/AccountSectionHeader'
import { accountCardClass, accountPrimaryButtonClass } from '../features/account/accountStyles'
import { AddressListSkeleton } from '../features/account/components/AccountSkeletons'
import { useMyOrders, useNow } from '../features/orders/hooks/useOrders'
import { canCompletePayment, countUnits, formatDeadline, isVisibleInHistory } from '../features/orders/orderStatus'
import OrderStatusBadge from '../features/orders/components/OrderStatusBadge'
import OrderItemImage from '../features/orders/components/OrderItemImage'
import CompletePaymentButton from '../features/orders/components/CompletePaymentButton'
import type { Order } from '../features/orders/types'
import { formatCOP, formatDateTime } from '../utils/formatters'

const MAX_THUMBNAILS = 4

function OrderCard({ order, now }: { order: Order; now: number }) {
  const units = countUnits(order)
  const payable = canCompletePayment(order, now)
  const extra = order.items.length - MAX_THUMBNAILS

  return (
    <article className={`${accountCardClass} ${payable ? 'border-footer/40' : ''}`}>
      <Link to={`/cuenta/pedidos/${order.id}`} className="group block" aria-label={`Ver el pedido #${order.id}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wide">Pedido #{order.id}</h3>
            <p className="mt-0.5 text-xs text-ink-muted">{formatDateTime(order.createdAtUtc)}</p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        <div className="mt-4 flex items-center gap-2">
          {order.items.slice(0, MAX_THUMBNAILS).map((item) => (
            <OrderItemImage key={item.id} url={item.productImageUrl} className="w-12" />
          ))}
          {extra > 0 && <span className="text-xs font-semibold text-ink-muted">+{extra}</span>}
          <ChevronRight
            size={18}
            aria-hidden="true"
            className="ml-auto text-ink-muted transition-transform group-hover:translate-x-0.5"
          />
        </div>

        <div className="mt-4 flex items-baseline justify-between text-sm">
          <span className="text-ink-muted">
            {units} {units === 1 ? 'unidad' : 'unidades'}
          </span>
          <span className="font-bold">{formatCOP(order.total)}</span>
        </div>
      </Link>

      {payable && order.paymentDeadlineUtc && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-card-line pt-4">
          <p className="text-xs text-ink-muted">
            Tienes hasta las <strong className="text-ink">{formatDeadline(order.paymentDeadlineUtc)}</strong> para pagar.
          </p>
          <CompletePaymentButton order={order} />
        </div>
      )}
    </article>
  )
}

function OrdersPage() {
  const { data: orders, isPending, error } = useMyOrders()
  const now = useNow()

  let content
  if (isPending) {
    content = <AddressListSkeleton />
  } else if (error) {
    content = <p className="py-10 text-center text-danger">{error.message}</p>
  } else {
    // Primero los que faltan por pagar; luego el historial, del más reciente al más antiguo
    const visible = orders.filter((order) => isVisibleInHistory(order, now))
    const pending = visible.filter((order) => canCompletePayment(order, now))
    const paid = visible.filter((order) => !canCompletePayment(order, now))

    content =
      visible.length === 0 ? (
        <div className={`${accountCardClass} flex flex-col items-center gap-3 py-10 text-center md:py-12`}>
          <Package size={36} strokeWidth={1.25} aria-hidden="true" className="text-ink-muted" />
          <p className="text-ink-muted">Todavía no tienes pedidos.</p>
          <Link to="/" className={accountPrimaryButtonClass}>
            Ir a la tienda
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {pending.length > 0 && (
            <div>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-muted">Pendientes de pago</h3>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {pending.map((order) => (
                  <li key={order.id}>
                    <OrderCard order={order} now={now} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          {paid.length > 0 && (
            <div>
              {pending.length > 0 && (
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-muted">Historial</h3>
              )}
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {paid.map((order) => (
                  <li key={order.id}>
                    <OrderCard order={order} now={now} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )
  }

  return (
    <section>
      <AccountSectionHeader title="Pedidos" />
      {content}
    </section>
  )
}

export default OrdersPage
