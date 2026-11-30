import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { adminCartKeys } from '../queryKeys'
import { getAdminCart, getAdminCartMetrics, getAdminCarts, getCartDemand } from '../services/adminCartService'
import type { AdminCartListParams, CartDemandParams } from '../types'

export function useAdminCarts(params: AdminCartListParams) {
  return useQuery({
    queryKey: adminCartKeys.list(params),
    queryFn: () => getAdminCarts(params),
    placeholderData: keepPreviousData,
  })
}

export function useAdminCart(id: number | null) {
  return useQuery({
    queryKey: adminCartKeys.detail(id ?? 0),
    queryFn: () => getAdminCart(id ?? 0),
    enabled: id !== null,
  })
}

export function useAdminCartMetrics(abandonedDays: number) {
  return useQuery({
    queryKey: adminCartKeys.summary(abandonedDays),
    queryFn: () => getAdminCartMetrics(abandonedDays),
    placeholderData: keepPreviousData,
  })
}

export function useCartDemand(params: CartDemandParams) {
  return useQuery({
    queryKey: adminCartKeys.demand(params),
    queryFn: () => getCartDemand(params),
    placeholderData: keepPreviousData,
  })
}
