import type { CartItem } from '../cart/types'

export type CartOwnerType = 'User' | 'Guest'
export type CartTypeFilter = 'All' | CartOwnerType
export type CartSortBy = 'LastActivity' | 'Total' | 'Created'

// GET /api/admin/carts
export interface AdminCartListParams {
  type?: CartTypeFilter
  withItems?: boolean
  inactiveDays?: number
  search?: string
  sortBy?: CartSortBy
  page?: number
}

// Los totales usan el precio ACTUAL del producto, con descuento
export interface AdminCartSummaryItem {
  id: number
  type: CartOwnerType
  usuarioId: number | null // null en carritos de invitado
  usuarioEmail: string | null
  usuarioNombre: string | null // null también si el usuario no completó su perfil
  itemsCount: number
  units: number
  total: number
  createdAtUtc: string
  updatedAtUtc: string
}

// GET /api/admin/carts/{id}
export interface AdminCartItem extends CartItem {
  currentStock: number
  isAvailable: boolean // Variante activa y producto visible en la tienda
  exceedsStock: boolean // quantity > currentStock
}

export interface AdminCartDetail extends AdminCartSummaryItem {
  items: AdminCartItem[]
}

// GET /api/admin/carts/summary. Solo cuenta carritos con productos
export interface AdminCartMetrics {
  activeCarts: number
  userCarts: number
  guestCarts: number
  totalUnits: number
  totalValue: number
  averageValue: number
  userCartsValue: number
  userCartsAverageValue: number
  guestCartsValue: number
  guestCartsAverageValue: number
  abandonedDays: number
  abandonedCarts: number
  abandonedValue: number
}

// GET /api/admin/carts/demand
export interface CartDemandParams {
  search?: string
  onlyShortage?: boolean
  page?: number
}

export interface CartDemandItem {
  variantId: number
  productId: number
  productName: string
  productImageUrl: string | null
  sizeName: string | null
  colorName: string | null
  sku: string
  isActive: boolean
  cartsCount: number
  unitsInCarts: number
  currentStock: number
  shortage: number // max(0, unitsInCarts - currentStock)
}

// Rango que acepta el backend para abandonedDays
export const ABANDONED_DAYS_OPTIONS = [7, 15, 30] as const
