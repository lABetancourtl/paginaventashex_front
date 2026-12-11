import { productBenefits } from '../../../config/storeInfo'
import { useFreeShippingThreshold } from '../../shipping/hooks/useShipping'
import { formatCOP } from '../../../utils/formatters'

function ProductBenefits() {
  // El beneficio de envío gratis usa el monto que define el admin; sin envío gratis, no se muestra
  const threshold = useFreeShippingThreshold()
  const benefits = productBenefits.flatMap((benefit) => {
    if (benefit.id !== 'free-shipping') return [benefit]
    return threshold ? [{ ...benefit, text: `En compras desde ${formatCOP(threshold)}.` }] : []
  })

  return (
    <ul className="space-y-4">
      {benefits.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex items-start gap-4">
          <Icon
            size={24}
            strokeWidth={1.25}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-ink-muted"
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-wide">{title}</p>
            <p className="text-sm text-ink-muted">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

export default ProductBenefits