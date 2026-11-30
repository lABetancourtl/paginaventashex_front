import type { SizeGroup } from '../catalog/types'

// ─── Tipos de movimiento de stock ────────────────────────────
export type StockMovementType =
  | 'InitialStock'
  | 'Restock'
  | 'CustomerReturn'
  | 'OrderCancellation'
  | 'Sale'
  | 'Damage'
  | 'Loss'
  | 'Adjustment'

// Los que el admin puede registrar con POST /api/inventory/movements
export type ManualMovementType = 'Restock' | 'CustomerReturn' | 'Damage' | 'Loss'

// Fila de GET /api/inventory/variants
export interface InventoryVariant {
  variantId: number
  productId: number
  productName: string
  productIsActive: boolean
  categoryId: number
  categoryName: string
  sizeGroup: SizeGroup | null
  sizeName: string | null
  colorName: string | null
  colorHexCode: string | null
  sku: string
  stock: number
  isActive: boolean // Variante activa
  lastMovementAtUtc: string | null
}

export interface InventoryVariantParams {
  search?: string
  categoryIds?: number[]
  productId?: number
  isActive?: boolean
  outOfStock?: boolean
  maxStock?: number
  page?: number
}

// Fila de GET /api/inventory/movements (del más reciente al más antiguo)
export interface StockMovement {
  id: number
  variantId: number
  productId: number
  productName: string
  sizeName: string | null
  colorName: string | null
  sku: string
  type: StockMovementType
  quantity: number // Con signo: + entra, − sale
  stockAfter: number
  note: string | null
  orderId: number | null
  createdByUsuarioId: number | null
  createdByEmail: string | null // null = generado por el sistema
  createdAtUtc: string
}

export interface StockMovementParams {
  search?: string
  variantId?: number
  productId?: number
  orderId?: number
  types?: StockMovementType[]
  from?: string // ISO UTC, inclusiva
  to?: string // ISO UTC, exclusiva
  page?: number
}

// Body de POST /api/inventory/movements: todo o nada
export interface CreateMovementRequest {
  type: ManualMovementType
  note: string | null
  items: { variantId: number; quantity: number }[] // quantity siempre positiva
}

// Body de POST /api/inventory/adjustments
export interface CreateAdjustmentRequest {
  variantId: number
  realStock: number
  note: string
}
