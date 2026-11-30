import type { InventoryVariant, ManualMovementType, StockMovementType } from './types'

export type MovementTone = 'success' | 'neutral' | 'warning' | 'danger' | 'info'

interface MovementTypeInfo {
  label: string
  tone: MovementTone
}

export const MOVEMENT_TYPES: Record<StockMovementType, MovementTypeInfo> = {
  InitialStock: { label: 'Inventario inicial', tone: 'neutral' },
  Restock: { label: 'Entrada de surtido', tone: 'success' },
  CustomerReturn: { label: 'Devolución de cliente', tone: 'info' },
  OrderCancellation: { label: 'Cancelación de pedido', tone: 'info' },
  Sale: { label: 'Venta', tone: 'neutral' },
  Damage: { label: 'Baja por desperfecto', tone: 'danger' },
  Loss: { label: 'Pérdida / robo', tone: 'danger' },
  Adjustment: { label: 'Ajuste por conteo', tone: 'warning' },
}

export const MOVEMENT_TYPE_VALUES = Object.keys(MOVEMENT_TYPES) as StockMovementType[]

export const MANUAL_MOVEMENT_TYPES: ManualMovementType[] = ['Restock', 'CustomerReturn', 'Damage', 'Loss']

// Las bajas restan stock y exigen una nota
export function isOutgoing(type: ManualMovementType): boolean {
  return type === 'Damage' || type === 'Loss'
}

export const MAX_NOTE_LENGTH = 500

// Umbral de "Poco stock"
export const LOW_STOCK = 5

// "Azul marino · M", o "Variante única" si no tiene talla ni color
export function variantLabel(variant: { sizeName: string | null; colorName: string | null }): string {
  return [variant.colorName, variant.sizeName].filter(Boolean).join(' · ') || 'Variante única'
}

export function stockLevel(variant: Pick<InventoryVariant, 'stock'>): 'out' | 'low' | 'ok' {
  if (variant.stock <= 0) return 'out'
  if (variant.stock <= LOW_STOCK) return 'low'
  return 'ok'
}

const shortDateTime = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

// "28 nov 2026, 2:30 p. m." en la hora local del navegador
export function formatShortDateTime(isoDateTime: string): string {
  return shortDateTime.format(new Date(isoDateTime))
}

// "2026-11-30" (fecha local) → medianoche local de ese día, en ISO UTC.
// Con addDays = 1 da el límite exclusivo "hasta el 30/11"
export function localDateToUtcIso(date: string, addDays = 0): string | undefined {
  const [year, month, day] = date.split('-').map(Number)
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day + addDays).toISOString()
}

// Solo dígitos, sin ceros a la izquierda
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
}
