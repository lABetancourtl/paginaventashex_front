import { m } from 'motion/react'
import { Truck } from 'lucide-react'
import { useFreeShippingThreshold } from '../../shipping/hooks/useShipping'
import RollingNumber from '../../../components/RollingNumber'

// Cuánto falta para el envío gratis. El monto lo define el admin (Pedidos → Envíos);
// si la tienda no ofrece envío gratis, la barra no se muestra
function FreeShippingBar({ total, className = '' }: { total: number; className?: string }) {
  const threshold = useFreeShippingThreshold()
  if (threshold === null || threshold <= 0) return null

  const missing = Math.max(threshold - total, 0)
  const reached = missing === 0
  const progress = Math.min(total / threshold, 1) * 100

  return (
    <div className={`space-y-2 ${className}`}>
      <p className="flex items-center gap-2 text-xs text-ink" aria-live="polite">
        <Truck size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-header" />
        {reached ? (
          <span className="font-semibold text-header">¡Tienes envío gratis!</span>
        ) : (
          <span>
            Te faltan{' '}
            {/* Los dígitos ruedan al cambiar, igual que el total de la bolsa */}
            <strong className="font-bold">
              <RollingNumber value={missing} currency />
            </strong>{' '}
            para el envío gratis
          </span>
        )}
      </p>
      <div
        role="progressbar"
        aria-label="Progreso hacia el envío gratis"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        className="h-1.5 overflow-hidden rounded-full bg-info-line"
      >
        {/* Avanza con suavidad cuando cambia el total (agregar, quitar, cambiar cantidad) */}
        <m.div
          className="h-full rounded-full bg-header"
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </div>
    </div>
  )
}

export default FreeShippingBar
