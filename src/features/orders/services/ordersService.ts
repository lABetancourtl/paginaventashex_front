import { apiGet } from '../../../api/client'
import type { PaymentInfo } from '../../checkout/types'
import type { Order } from '../types'

// Pedidos del usuario con sesión, del más reciente al más antiguo
export function getMyOrders(): Promise<Order[]> {
  return apiGet<Order[]>('/orders')
}

export function getOrder(id: number): Promise<Order> {
  return apiGet<Order>(`/orders/${id}`)
}

// Datos firmados para pagar en Wompi un pedido pendiente (cada intento lleva otra referencia)
export function getOrderPaymentInfo(id: number): Promise<PaymentInfo> {
  return apiGet<PaymentInfo>(`/payments/orders/${id}/payment-info`)
}
