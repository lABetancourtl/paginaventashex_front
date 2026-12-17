import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../auth/hooks/useAuth'
import { orderKeys } from '../queryKeys'
import { getMyOrders, getOrder } from '../services/ordersService'

export function useMyOrders() {
  const { isAuthenticated } = useAuth()
  return useQuery({ queryKey: orderKeys.all, queryFn: getMyOrders, enabled: isAuthenticated })
}

export function useOrder(id: number) {
  const { isAuthenticated } = useAuth()
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: () => getOrder(id),
    enabled: isAuthenticated && Number.isInteger(id) && id > 0,
    retry: false,
  })
}

// Hora actual que se actualiza sola: para que un plazo de pago vencido desaparezca sin recargar
export function useNow(intervalMs = 15_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])
  return now
}
