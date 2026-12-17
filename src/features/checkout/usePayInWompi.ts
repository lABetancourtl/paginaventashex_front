import { useNavigate } from 'react-router'
import { openWompiCheckout } from './wompi'
import type { WompiCustomer, WompiShippingAddress } from './wompi'
import type { PaymentInfo } from './types'

export const RESULT_PATH = '/checkout/resultado'

// Abre la ventana de pago de Wompi. Al terminar una transacción (o al volver de PSE/Bancolombia)
// el cliente llega a /checkout/resultado, que confirma el pago con el backend.
// Lo usan el checkout, el pedido pendiente y "Mis pedidos"
export function usePayInWompi() {
  const navigate = useNavigate()

  return (customer: WompiCustomer, shippingAddress: WompiShippingAddress, payment: PaymentInfo) =>
    openWompiCheckout({
      payment,
      customer,
      shippingAddress,
      redirectUrl: `${window.location.origin}${RESULT_PATH}`,
      onTransaction: (transaction) => navigate(`${RESULT_PATH}?id=${encodeURIComponent(transaction.id)}`),
    })
}

// El costo del envío aún no se cobra: gratis desde el umbral, si no queda por confirmar
export function shippingLabelFor(total: number, threshold: number | null): string {
  return threshold !== null && threshold > 0 && total >= threshold ? 'Gratis' : 'Por confirmar'
}
