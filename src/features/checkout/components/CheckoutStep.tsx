import type { ReactNode } from 'react'
import { Check, Minus, Plus } from 'lucide-react'

export type StepStatus = 'open' | 'done' | 'locked'

interface CheckoutStepProps {
  number: number
  total: number
  title: string
  status: StepStatus
  onEdit?: () => void // Pasos ya hechos: al tocar la cabecera se vuelven a abrir
  summary?: ReactNode // Lo que se ve del paso ya hecho
  children: ReactNode
}

// Un paso del checkout: cabecera "TÍTULO · 1 de 3" y su contenido.
// Abierto muestra el formulario; hecho, un resumen; bloqueado, solo la cabecera
function CheckoutStep({ number, total, title, status, onEdit, summary, children }: CheckoutStepProps) {
  const headingId = `checkout-step-${number}`
  const canEdit = status === 'done' && onEdit

  const headerContent = (
    <>
      <span className="flex items-center gap-2.5">
        {status === 'done' && <Check size={18} strokeWidth={2} aria-hidden="true" className="text-sale-price" />}
        <span id={headingId} className="text-xs font-bold uppercase tracking-wider">
          {title}
        </span>
      </span>
      <span className="flex items-center gap-2 text-sm font-semibold tabular-nums">
        {number} de {total}
        {status === 'open' ? (
          <Minus size={16} strokeWidth={2} aria-hidden="true" />
        ) : (
          <Plus size={16} strokeWidth={2} aria-hidden="true" className={status === 'locked' ? 'opacity-30' : ''} />
        )}
      </span>
    </>
  )

  const headerClass = 'flex w-full items-center justify-between gap-3 px-5 py-4 text-left'

  return (
    <section aria-labelledby={headingId} className="border border-line bg-canvas">
      {canEdit ? (
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Editar ${title.toLowerCase()}`}
          className={`${headerClass} hover:bg-cart-chrome`}
        >
          {headerContent}
        </button>
      ) : (
        <div className={`${headerClass} ${status === 'locked' ? 'text-ink-muted' : ''}`}>{headerContent}</div>
      )}

      {status === 'open' && <div className="border-t border-line px-5 py-6">{children}</div>}
      {status === 'done' && summary && (
        <div className="border-t border-line px-5 py-4 text-sm leading-relaxed">{summary}</div>
      )}
    </section>
  )
}

export default CheckoutStep
