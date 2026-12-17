import type { CartItem } from '../cart/types'
import type { WompiCustomer, WompiEnv, WompiShippingAddress } from './wompi'

// ─── Pedido creado que todavía no se ha pagado ───────────────
// Al crear el pedido la bolsa queda vacía, así que se guarda aquí lo necesario para mostrar
// el resumen y reintentar el pago (si cierra la ventana de Wompi, si el pago es rechazado,
// o al volver de PSE). sessionStorage: dura lo que la pestaña
const STORAGE_KEY = 'pendingOrder'

export interface PendingOrder {
  orderId: number
  accessKey: string
  expiresAt: string // UTC: si no paga antes, el pedido se cancela y se libera el stock
  env: WompiEnv
  items: CartItem[]
  total: number
  customer: WompiCustomer
  shippingAddress: WompiShippingAddress
}

export function loadPendingOrder(): PendingOrder | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    const order = raw ? (JSON.parse(raw) as PendingOrder) : null
    // Guardado por una versión anterior, sin plazo: no se puede saber si sigue vigente
    if (order && !order.expiresAt) {
      sessionStorage.removeItem(STORAGE_KEY)
      return null
    }
    return order
  } catch {
    return null
  }
}

export function isPendingOrderExpired(order: PendingOrder, now = Date.now()): boolean {
  return now >= new Date(order.expiresAt).getTime()
}

export function savePendingOrder(order: PendingOrder): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(order))
  } catch {
    // Sin almacenamiento solo se pierde la opción de reintentar tras recargar
  }
}

export function clearPendingOrder(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nada que borrar
  }
}
