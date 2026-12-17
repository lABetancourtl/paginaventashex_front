import { Link } from 'react-router'
import { ImageOff, Lock } from 'lucide-react'
import { cloudinaryUrl } from '../../../utils/cloudinary'
import { formatCOP } from '../../../utils/formatters'
import { secondaryButtonClass } from '../../../components/formStyles'
import type { CartItem } from '../../cart/types'

interface OrderSummaryProps {
  items: CartItem[]
  total: number
  shippingLabel: string
  termsAccepted: boolean
  onTermsChange?: (accepted: boolean) => void // Sin esto (pedido ya creado) no se muestra la casilla
  canPay: boolean // Pasos 1 y 2 completos
  blockedHint?: string // Qué falta para pagar, si no se puede
  isPaying: boolean
  payError: string | null
  payLabel: string
  onPay: () => void
  onBack?: () => void
}

// Columna derecha: productos, totales, términos y el botón de pago
function OrderSummary({
  items,
  total,
  shippingLabel,
  termsAccepted,
  onTermsChange,
  canPay,
  blockedHint = 'Completa tus datos y la dirección para pagar.',
  isPaying,
  payError,
  payLabel,
  onPay,
  onBack,
}: OrderSummaryProps) {
  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const needsTerms = Boolean(onTermsChange) && !termsAccepted

  return (
    <section aria-labelledby="order-summary-title" className="border border-line bg-canvas">
      <div className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-4">
        <h2 id="order-summary-title" className="text-base font-bold">
          Resumen de compra
        </h2>
        <span className="text-sm text-ink-muted">
          {count} {count === 1 ? 'unidad' : 'unidades'}
        </span>
      </div>

      <ul className="max-h-[22rem] divide-y divide-line overflow-y-auto px-5">
        {items.map((item) => {
          const variant = [item.colorName, item.sizeName && `Talla ${item.sizeName}`].filter(Boolean).join(' · ')
          const hasDiscount = item.discountPercent !== null && item.discountPercent > 0
          return (
            <li key={item.id} className="flex gap-3 py-4">
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden">
                {item.productImageUrl ? (
                  <img
                    src={cloudinaryUrl(item.productImageUrl, 160)}
                    alt=""
                    loading="lazy"
                    className="size-full object-contain"
                  />
                ) : (
                  <ImageOff size={18} strokeWidth={1.25} aria-hidden="true" className="text-ink-muted/50" />
                )}
              </div>
              <div className="min-w-0 flex-1 text-xs leading-relaxed">
                <p className="font-bold uppercase">{item.productName}</p>
                {variant && <p className="text-ink-muted">{variant}</p>}
                <p className="tabular-nums">
                  {hasDiscount && (
                    <span className="mr-1.5 text-ink-muted line-through">
                      <span className="sr-only">Antes </span>
                      {formatCOP(item.productPrice)}
                    </span>
                  )}
                  {formatCOP(item.finalPrice)}
                </p>
                <p className="text-ink-muted">Cantidad: {item.quantity}</p>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="space-y-4 border-t border-line px-5 py-5">
        <dl className="space-y-1.5 text-xs font-bold uppercase tracking-wide">
          <div className="flex justify-between gap-3">
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{formatCOP(total)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Gastos del envío</dt>
            <dd>{shippingLabel}</dd>
          </div>
          <div className="flex justify-between gap-3 pt-1 text-base font-extrabold normal-case">
            <dt className="uppercase">Total</dt>
            <dd className="tabular-nums">{formatCOP(total)}</dd>
          </div>
        </dl>

        {onTermsChange && (
          <label className="flex items-start gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => onTermsChange(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-footer"
            />
            <span>
              Leí y acepto los{' '}
              <Link
                to="/info/terminos-y-condiciones"
                target="_blank"
                rel="noopener"
                className="underline underline-offset-2 hover:text-ink-muted"
              >
                Términos y Condiciones
              </Link>
            </span>
          </label>
        )}

        {payError && (
          <p role="alert" className="text-sm text-danger">
            {payError}
          </p>
        )}

        {onBack && (
          <button type="button" onClick={onBack} className={`${secondaryButtonClass} text-xs`}>
            Volver a la bolsa
          </button>
        )}

        <button
          type="button"
          onClick={onPay}
          disabled={!canPay || needsTerms || isPaying}
          className="flex h-[3.125rem] w-full items-center justify-center gap-2.5 rounded-lg bg-footer px-6 text-xs font-bold uppercase tracking-[0.08em] text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Lock size={16} strokeWidth={2} aria-hidden="true" />
          {isPaying ? 'Preparando el pago...' : payLabel}
        </button>

        {!canPay && blockedHint && <p className="text-center text-xs text-ink-muted">{blockedHint}</p>}
        {canPay && needsTerms && (
          <p className="text-center text-xs text-ink-muted">Acepta los términos y condiciones para continuar.</p>
        )}
      </div>
    </section>
  )
}

export default OrderSummary
