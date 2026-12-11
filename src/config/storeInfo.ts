import { Clock, CreditCard, Package, Undo2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

// PROVISIONAL: beneficios del detalle de producto (reemplazar por los reales)

// ─── Beneficios debajo del botón de compra ───────────────────
export interface StoreBenefit {
  id: string
  icon: LucideIcon
  title: string
  text: string
}

export const productBenefits: StoreBenefit[] = [
  {
    id: 'free-shipping',
    icon: Package,
    title: 'Envíos gratis',
    text: '', // Se completa con el monto del admin
  },
  {
    id: 'delivery',
    icon: Clock,
    title: 'Te llega en 3 a 5 días',
    text: 'Días hábiles para ciudades principales.',
  },
  {
    id: 'returns',
    icon: Undo2,
    title: 'Cambios fáciles',
    text: 'Tienes 30 días para cambiar tu prenda.',
  },
  {
    id: 'payments',
    icon: CreditCard,
    title: 'Métodos de pago',
    text: 'Tarjeta de crédito, débito, PSE y Nequi.',
  },
]

// Los textos de Envíos y Devoluciones del detalle de producto, y el monto de envío gratis,
// ahora se editan desde el admin (Contenido) y vienen de /api/content
