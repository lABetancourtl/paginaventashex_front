import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiRequestError } from '../../../api/client'
import { productKeys } from '../../catalog/queryKeys'
import { inventoryKeys } from '../queryKeys'
import {
  createAdjustment,
  createMovement,
  getInventoryVariants,
  getStockMovements,
} from '../services/inventoryService'
import type {
  CreateAdjustmentRequest,
  CreateMovementRequest,
  InventoryVariantParams,
  StockMovementParams,
} from '../types'

export function useInventoryVariants(params: InventoryVariantParams, enabled = true) {
  return useQuery({
    queryKey: inventoryKeys.variants(params),
    queryFn: () => getInventoryVariants(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useStockMovements(params: StockMovementParams) {
  return useQuery({
    queryKey: inventoryKeys.movements(params),
    queryFn: () => getStockMovements(params),
    placeholderData: keepPreviousData,
  })
}

// Otro proceso cambió el stock al mismo tiempo: hay que recargar y dejar reintentar
export function isConcurrencyConflict(error: unknown): boolean {
  return error instanceof ApiRequestError && (error.code === 'CONCURRENCY_CONFLICT' || error.status === 409)
}

// El stock aparece en el inventario y en los productos: se refresca todo.
// También tras un 409, para que el admin vea los datos actuales antes de reintentar
function useInvalidateStock() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
      queryClient.invalidateQueries({ queryKey: productKeys.all }),
    ])
}

export function useCreateMovement() {
  const invalidate = useInvalidateStock()
  return useMutation({
    mutationFn: (request: CreateMovementRequest) => createMovement(request),
    onSuccess: invalidate,
    onError: (error) => {
      if (isConcurrencyConflict(error)) invalidate()
    },
  })
}

export function useCreateAdjustment() {
  const invalidate = useInvalidateStock()
  return useMutation({
    mutationFn: (request: CreateAdjustmentRequest) => createAdjustment(request),
    onSuccess: invalidate,
    onError: (error) => {
      if (isConcurrencyConflict(error)) invalidate()
    },
  })
}
