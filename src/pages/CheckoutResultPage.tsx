import { useEffect } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../features/auth/hooks/useAuth'
import { orderKeys } from '../features/orders/queryKeys'
import { CircleCheck, CircleX, Clock } from 'lucide-react'
import Seo from '../components/Seo'
import { primaryButtonClass, secondaryButtonClass } from '../components/formStyles'
import { verifyPayment } from '../features/checkout/services/checkoutService'
import { clearPendingOrder, loadPendingOrder } from '../features/checkout/pendingOrder'

const POLL_MS = 3000

// A esta página vuelve el cliente tras pagar: desde la ventana de Wompi o desde PSE/Bancolombia (?id=)
function CheckoutResultPage() {
  const [searchParams] = useSearchParams()
  const id = searchParams.get('id')
  const pending = loadPendingOrder()
  const { isAuthenticated } = useAuth()
  const queryClient = useQueryClient()

  // El backend consulta Wompi y registra el resultado (confirma el pedido aunque el webhook no llegue)
  const transaction = useQuery({
    queryKey: ['payment-verification', id],
    queryFn: () => verifyPayment(id!),
    enabled: Boolean(id),
    retry: 1,
    // Mientras Wompi lo esté procesando, se vuelve a consultar
    refetchInterval: (query) => (query.state.data?.transactionStatus === 'PENDING' ? POLL_MS : false),
  })

  const status = transaction.data?.transactionStatus
  const orderId = transaction.data?.orderId

  // Pago aprobado: ya no hay nada que reintentar
  useEffect(() => {
    if (status && status !== 'PENDING') queryClient.invalidateQueries({ queryKey: orderKeys.all })
    if (status === 'APPROVED') clearPendingOrder()
  }, [status, queryClient])

  if (!id) return <Navigate to="/checkout" replace />

  let content
  if (transaction.isPending) {
    content = <p className="text-sm text-ink-muted">Consultando el estado de tu pago...</p>
  } else if (transaction.error) {
    content = (
      <>
        <p role="alert" className="text-sm text-danger">
          {transaction.error.message}
        </p>
        <button type="button" onClick={() => transaction.refetch()} className={secondaryButtonClass}>
          Reintentar
        </button>
      </>
    )
  } else if (status === 'APPROVED' && transaction.data.orderStatus === 'Cancelado') {
    // Pagó cuando el plazo ya había vencido: el pedido quedó con devolución pendiente
    content = (
      <>
        <Clock size={48} strokeWidth={1.25} aria-hidden="true" className="text-ink-muted" />
        <h1 className="text-lg font-extrabold uppercase tracking-wide">Recibimos tu pago, pero el pedido venció</h1>
        <p className="text-sm text-ink-muted">
          El pago del pedido <strong>#{orderId}</strong> llegó después del tiempo límite y el pedido ya se había
          cancelado. Te devolveremos el dinero; te contactaremos por correo.
        </p>
        <Link to="/" className={`${secondaryButtonClass} text-center`}>
          Volver a la tienda
        </Link>
      </>
    )
  } else if (status === 'APPROVED') {
    content = (
      <>
        <CircleCheck size={48} strokeWidth={1.25} aria-hidden="true" className="text-sale-price" />
        <h1 className="text-lg font-extrabold uppercase tracking-wide">¡Gracias por tu compra!</h1>
        <p className="text-sm">
          Recibimos el pago de tu pedido <strong>#{orderId}</strong>. Lo estamos preparando
          para enviarlo.
        </p>
        <Link to="/" className={`${primaryButtonClass} text-center`}>
          Seguir comprando
        </Link>
        {isAuthenticated && orderId && (
          <Link to={`/cuenta/pedidos/${orderId}`} className="text-xs text-ink-muted underline underline-offset-4 hover:text-ink">
            Ver mi pedido
          </Link>
        )}
      </>
    )
  } else if (status === 'PENDING') {
    content = (
      <>
        <Clock size={48} strokeWidth={1.25} aria-hidden="true" className="text-ink-muted" />
        <h1 className="text-lg font-extrabold uppercase tracking-wide">Estamos confirmando tu pago</h1>
        <p className="text-sm text-ink-muted">
          Esto puede tardar unos segundos. No cierres esta página; se actualizará sola.
        </p>
      </>
    )
  } else {
    content = (
      <>
        <CircleX size={48} strokeWidth={1.25} aria-hidden="true" className="text-danger" />
        <h1 className="text-lg font-extrabold uppercase tracking-wide">Tu pago no se completó</h1>
        <p className="text-sm text-ink-muted">
          {status === 'DECLINED'
            ? 'La transacción fue rechazada. Puedes intentarlo de nuevo con otro método de pago.'
            : 'Hubo un problema con la transacción. Puedes intentarlo de nuevo.'}
        </p>
        {pending ? (
          <Link to="/checkout" className={`${primaryButtonClass} text-center`}>
            Intentar de nuevo
          </Link>
        ) : isAuthenticated && orderId ? (
          // Pagado desde "Mis pedidos": ahí está el botón para reintentar mientras siga en plazo
          <Link to={`/cuenta/pedidos/${orderId}`} className={`${primaryButtonClass} text-center`}>
            Volver a mi pedido
          </Link>
        ) : (
          <Link to="/" className={`${secondaryButtonClass} text-center`}>
            Volver a la tienda
          </Link>
        )}
      </>
    )
  }

  return (
    <>
      <Seo title="Resultado del pago" noindex />
      <div className="mx-auto max-w-md px-4 py-16">
        <section className="flex flex-col items-center gap-4 border border-line bg-canvas px-6 py-10 text-center">
          {content}
        </section>
      </div>
    </>
  )
}

export default CheckoutResultPage
