import { apiPost } from '../../../api/client'
import type { CheckoutRequest, CheckoutResult, PaymentInfo, PaymentVerification } from '../types'

// Crea el pedido con la bolsa actual (con sesión o como invitado) y retorna los datos de pago
export function checkout(request: CheckoutRequest): Promise<CheckoutResult> {
  // Crear el pedido toca varias tablas: más margen que una petición normal
  return apiPost<CheckoutResult>('/checkout', request, { timeout: 20000 })
}

// Nuevo intento de pago de un pedido pendiente (cada intento lleva otra referencia en Wompi)
export function retryPayment(orderId: number, accessKey: string): Promise<PaymentInfo> {
  return apiPost<PaymentInfo>(`/checkout/orders/${orderId}/payment`, { accessKey })
}

// Estado del pago según Wompi, registrado en la tienda: no depende de que el webhook haya llegado
export function verifyPayment(transactionId: string): Promise<PaymentVerification> {
  return apiPost<PaymentVerification>(`/payments/transactions/${encodeURIComponent(transactionId)}/verify`, {})
}
