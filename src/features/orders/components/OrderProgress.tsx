import { Check } from 'lucide-react'
import type { OrderStatus } from '../types'

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'Confirmado', label: 'Pago confirmado' },
  { status: 'Enviado', label: 'Despachado' },
  { status: 'Entregado', label: 'Entregado' },
]

// Avance del despacho de un pedido pagado: Pago confirmado → Despachado → Entregado
function OrderProgress({ status }: { status: OrderStatus }) {
  const current = STEPS.findIndex((step) => step.status === status)

  return (
    <ol className="flex items-start" aria-label="Avance del pedido">
      {STEPS.map((step, index) => {
        const done = index <= current
        return (
          <li key={step.status} className="relative flex flex-1 flex-col items-center text-center">
            {/* Línea que une con el paso anterior */}
            {index > 0 && (
              <span
                aria-hidden="true"
                className={`absolute top-3.5 right-1/2 h-0.5 w-full ${done ? 'bg-footer' : 'bg-line'}`}
              />
            )}
            <span
              className={`relative z-10 flex size-7 items-center justify-center rounded-full border-2 ${
                done ? 'border-footer bg-footer text-white' : 'border-line bg-white text-ink-muted'
              }`}
            >
              {done ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <span className="text-xs">{index + 1}</span>}
            </span>
            <span className={`mt-2 text-[0.6875rem] font-semibold ${done ? 'text-ink' : 'text-ink-muted'}`}>
              {step.label}
              {index === current && <span className="sr-only"> (estado actual)</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export default OrderProgress
