import type { Order, OrderStatus } from './types'

// Cómo ve el cliente cada estado
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PendientePago: 'Pendiente de pago',
  Confirmado: 'Pago confirmado',
  Enviado: 'Despachado',
  Entregado: 'Entregado',
  Cancelado: 'Cancelado',
}

export const ORDER_STATUS_DESCRIPTIONS: Record<OrderStatus, string> = {
  PendientePago: 'Tu pedido está reservado. Completa el pago antes de que venza el plazo.',
  Confirmado: 'Recibimos tu pago. Ahora procedemos con el despacho.',
  Enviado: 'Tu pedido va en camino.',
  Entregado: 'Tu pedido fue entregado. ¡Gracias por tu compra!',
  Cancelado: 'Este pedido fue cancelado.',
}

const PAID_STATUSES: OrderStatus[] = ['Confirmado', 'Enviado', 'Entregado']

// Un pedido pendiente se puede pagar mientras no venza su plazo
export function canCompletePayment(order: Order, now = Date.now()): boolean {
  return (
    order.status === 'PendientePago' &&
    order.paymentDeadlineUtc !== null &&
    new Date(order.paymentDeadlineUtc).getTime() > now
  )
}

// "Mis pedidos" muestra los pagados y los pendientes aún en plazo; los cancelados no
export function isVisibleInHistory(order: Order, now = Date.now()): boolean {
  return PAID_STATUSES.includes(order.status) || canCompletePayment(order, now)
}

export function formatDeadline(isoUtc: string): string {
  return new Date(isoUtc).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })
}

export function countUnits(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0)
}
