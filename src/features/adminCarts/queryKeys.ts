import type { AdminCartListParams, CartDemandParams } from './types'

export const adminCartKeys = {
  all: ['admin-carts'] as const,
  list: (params: AdminCartListParams) => ['admin-carts', 'list', params] as const,
  detail: (id: number) => ['admin-carts', 'detail', id] as const,
  summary: (abandonedDays: number) => ['admin-carts', 'summary', abandonedDays] as const,
  demand: (params: CartDemandParams) => ['admin-carts', 'demand', params] as const,
}
