import { ORDER_STATUS_LABELS } from '../orderStatus'
import type { OrderStatus } from '../types'

const STATUS_STYLES: Record<OrderStatus, string> = {
  PendientePago: 'bg-surface-soft text-ink',
  Confirmado: 'bg-info-soft text-footer',
  Enviado: 'bg-mint text-footer',
  Entregado: 'bg-sale-price/12 text-sale-price',
  Cancelado: 'bg-danger/10 text-danger',
}

function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[0.625rem] font-bold uppercase tracking-wider ${STATUS_STYLES[status]}`}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  )
}

export default OrderStatusBadge
