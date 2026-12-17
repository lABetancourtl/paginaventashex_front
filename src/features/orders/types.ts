import type { TipoDocumento } from '../profile/types'

export type OrderStatus = 'PendientePago' | 'Confirmado' | 'Enviado' | 'Entregado' | 'Cancelado'
export type RefundStatus = 'NotRequired' | 'Pending' | 'Completed'

export interface OrderItem {
  id: number
  productId: number
  variantId: number | null
  productName: string
  productImageUrl: string | null
  sizeName: string | null
  colorName: string | null
  sku: string | null
  basePrice: number // Precio sin descuento al comprar
  discountPercent: number | null
  productPrice: number // Lo que pagó por unidad
  quantity: number
  subtotal: number
}

// Respuesta de GET /api/orders y GET /api/orders/{id}
export interface Order {
  id: number
  status: OrderStatus
  total: number
  departamentoNombre: string
  municipioNombre: string
  direccionTexto: string
  informacionAdicional: string | null
  barrio: string | null
  nombreQuienRecibe: string
  createdAtUtc: string
  refundStatus: RefundStatus
  refundedAtUtc: string | null
  paymentDeadlineUtc: string | null // Solo en PendientePago: hasta cuándo se puede pagar
  compradorEmail: string | null
  compradorNombre: string | null
  compradorApellido: string | null
  compradorTelefono: string | null
  compradorTipoDocumento: TipoDocumento | null
  compradorDocumento: string | null
  items: OrderItem[]
}
