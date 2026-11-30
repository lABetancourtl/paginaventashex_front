import { apiGet } from '../../../api/client'
import type { PagedResult } from '../../../types/api'
import type {
  AdminCartDetail,
  AdminCartListParams,
  AdminCartMetrics,
  AdminCartSummaryItem,
  CartDemandItem,
  CartDemandParams,
} from '../types'

// Solo lectura: el admin consulta los carritos, no los modifica
export function getAdminCarts(params: AdminCartListParams): Promise<PagedResult<AdminCartSummaryItem>> {
  return apiGet<PagedResult<AdminCartSummaryItem>>('/admin/carts', params)
}

export function getAdminCart(id: number): Promise<AdminCartDetail> {
  return apiGet<AdminCartDetail>(`/admin/carts/${id}`)
}

export function getAdminCartMetrics(abandonedDays: number): Promise<AdminCartMetrics> {
  return apiGet<AdminCartMetrics>('/admin/carts/summary', { abandonedDays })
}

export function getCartDemand(params: CartDemandParams): Promise<PagedResult<CartDemandItem>> {
  return apiGet<PagedResult<CartDemandItem>>('/admin/carts/demand', params)
}
