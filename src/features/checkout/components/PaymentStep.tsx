import { CreditCard, Landmark, ShieldCheck, Smartphone } from 'lucide-react'
import type { ReactNode } from 'react'

// Métodos que ofrece Wompi en Colombia. Los que aparecen en la ventana de pago dependen
// de lo que la tienda tenga habilitado en su cuenta de Wompi
const METHODS: { label: string; detail: string; icon: ReactNode }[] = [
  {
    label: 'Tarjeta de crédito o débito',
    detail: 'Visa, Mastercard, American Express, Diners',
    icon: <CreditCard size={20} strokeWidth={1.5} aria-hidden="true" />,
  },
  { label: 'PSE', detail: 'Débito desde tu cuenta bancaria', icon: <Landmark size={20} strokeWidth={1.5} aria-hidden="true" /> },
  { label: 'Nequi', detail: 'Desde la app de Nequi', icon: <Smartphone size={20} strokeWidth={1.5} aria-hidden="true" /> },
  {
    label: 'Botón Bancolombia',
    detail: 'Desde tu cuenta Bancolombia',
    icon: <Landmark size={20} strokeWidth={1.5} aria-hidden="true" />,
  },
]

// Paso 3: el pago se hace en la ventana de Wompi (sus formularios, no los de la tienda)
function PaymentStep() {
  return (
    <div className="space-y-5">
      <p className="text-sm">Puedes pagar con:</p>
      <ul className="space-y-2">
        {METHODS.map((method) => (
          <li key={method.label} className="flex items-center gap-3 border border-line px-4 py-3">
            <span className="text-ink-muted">{method.icon}</span>
            <span className="text-sm">
              <span className="block font-semibold">{method.label}</span>
              <span className="block text-xs text-ink-muted">{method.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="flex items-start gap-2.5 bg-info-soft px-4 py-3 text-sm">
        <ShieldCheck size={20} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0 text-header" />
        <span>
          Al tocar <strong>Pago seguro</strong> se abrirá la ventana de <strong>Wompi</strong> (Bancolombia), donde eliges el
          método y escribes los datos de pago. Esos datos no pasan por nuestra tienda.
        </span>
      </p>
    </div>
  )
}

export default PaymentStep
