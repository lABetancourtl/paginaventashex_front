import { apiGet, apiPost } from '../../../api/client'
import type { PagedResult } from '../../../types/api'
import type {
  CreateAdjustmentRequest,
  CreateMovementRequest,
  InventoryVariant,
  InventoryVariantParams,
  StockMovement,
  StockMovementParams,
} from '../types'

// Los arreglos viajan repitiendo la clave (?types=Restock&types=Damage): lo hace el paramsSerializer
export function getInventoryVariants(params: InventoryVariantParams): Promise<PagedResult<InventoryVariant>> {
  return apiGet<PagedResult<InventoryVariant>>('/inventory/variants', params)
}

// Todas las variantes de un producto, recorriendo las páginas
export async function getAllProductVariants(productId: number): Promise<InventoryVariant[]> {
  const first = await getInventoryVariants({ productId, page: 1 })
  const items = [...first.items]
  for (let page = 2; page <= first.totalPages; page++) {
    const next = await getInventoryVariants({ productId, page })
    items.push(...next.items)
  }
  return items
}

export function getStockMovements(params: StockMovementParams): Promise<PagedResult<StockMovement>> {
  return apiGet<PagedResult<StockMovement>>('/inventory/movements', params)
}

// Devuelve cuántas variantes se movieron
export function createMovement(request: CreateMovementRequest): Promise<number> {
  return apiPost<number>('/inventory/movements', request)
}

// Devuelve el nuevo stock
export function createAdjustment(request: CreateAdjustmentRequest): Promise<number> {
  return apiPost<number>('/inventory/adjustments', request)
}
