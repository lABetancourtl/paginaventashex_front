import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Lock } from 'lucide-react'
import { useAuth } from '../../auth/hooks/useAuth'
import { usePayInWompi } from '../../checkout/usePayInWompi'
import { getOrderPaymentInfo } from '../services/ordersService'
import { orderKeys } from '../queryKeys'
import { accountPrimaryButtonClass } from '../../account/accountStyles'
import type { Order } from '../types'

interface CompletePaymentButtonProps {
  order: Order
  className?: string
}

// Abre Wompi para pagar un pedido pendiente con los datos con los que se compró
function CompletePaymentButton({ order, className = '' }: CompletePaymentButtonProps) {
  const { session } = useAuth()
  const payInWompi = usePayInWompi()
  const queryClient = useQueryClient()
  const [isOpening, setIsOpening] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pay = async () => {
    setIsOpening(true)
    setError(null)
    try {
      const payment = await getOrderPaymentInfo(order.id)
      const phone = order.compradorTelefono ?? ''
      await payInWompi(
        {
          email: order.compradorEmail ?? session?.email ?? '',
          fullName: `${order.compradorNombre ?? ''} ${order.compradorApellido ?? ''}`.trim() || order.nombreQuienRecibe,
          phoneNumber: phone,
          legalId: order.compradorDocumento ?? '',
          legalIdType: order.compradorTipoDocumento ?? 'CC',
        },
        {
          addressLine1: order.direccionTexto,
          addressLine2: [order.informacionAdicional, order.barrio].filter(Boolean).join(', ') || undefined,
          city: order.municipioNombre,
          region: order.departamentoNombre,
          name: order.nombreQuienRecibe,
          phoneNumber: phone,
        },
        payment,
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos abrir el pago. Intenta de nuevo.')
      // Si el plazo venció, el pedido ya no está pendiente: se refresca la lista
      queryClient.invalidateQueries({ queryKey: orderKeys.all })
    } finally {
      setIsOpening(false)
    }
  }

  return (
    <div className={className}>
      <button type="button" onClick={pay} disabled={isOpening} className={`${accountPrimaryButtonClass} gap-2`}>
        <Lock size={13} strokeWidth={2.25} aria-hidden="true" />
        {isOpening ? 'Abriendo el pago...' : 'Completar pago'}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export default CompletePaymentButton
