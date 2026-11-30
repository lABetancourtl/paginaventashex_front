import type { InventoryVariantParams, StockMovementParams } from './types'

export const inventoryKeys = {
  all: ['inventory'] as const,
  variants: (params: InventoryVariantParams) => ['inventory', 'variants', params] as const,
  movements: (params: StockMovementParams) => ['inventory', 'movements', params] as const,
}
