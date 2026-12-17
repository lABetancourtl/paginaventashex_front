import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ShoppingBag } from 'lucide-react'
import Seo from '../components/Seo'
import { primaryButtonClass } from '../components/formStyles'
import { useAuth } from '../features/auth/hooks/useAuth'
import { useCart } from '../features/cart/hooks/useCart'
import { cartKeys } from '../features/cart/queryKeys'
import { useCartUi } from '../features/cart/context/CartUiContext'
import type { Cart } from '../features/cart/types'
import { useProfile } from '../features/profile/hooks/useProfile'
import { profileKeys } from '../features/profile/queryKeys'
import { addressKeys } from '../features/addresses/queryKeys'
import { TIPO_DOCUMENTO_LABELS } from '../features/profile/types'
import type { Profile } from '../features/profile/types'
import { useFreeShippingThreshold } from '../features/shipping/hooks/useShipping'
import CheckoutStep from '../features/checkout/components/CheckoutStep'
import BuyerStep from '../features/checkout/components/BuyerStep'
import ShippingStep from '../features/checkout/components/ShippingStep'
import PaymentStep from '../features/checkout/components/PaymentStep'
import OrderSummary from '../features/checkout/components/OrderSummary'
import { buyerValuesFromProfile, emptyBuyerValues, isBuyerComplete, toBuyer } from '../features/checkout/buyerForm'
import type { BuyerFormValues } from '../features/checkout/buyerForm'
import { checkout, retryPayment } from '../features/checkout/services/checkoutService'
import { wompiEnvFor } from '../features/checkout/wompi'
import { shippingLabelFor, usePayInWompi } from '../features/checkout/usePayInWompi'
import { clearPendingOrder, isPendingOrderExpired, loadPendingOrder, savePendingOrder } from '../features/checkout/pendingOrder'
import type { PendingOrder } from '../features/checkout/pendingOrder'
import type { CheckoutShipping } from '../features/checkout/types'


// ─── Página ─────────────────────────────────────────────────
function CheckoutPage() {
  const { session, isAuthenticated } = useAuth()
  const cart = useCart()
  const profile = useProfile()
  const [pending, setPending] = useState<PendingOrder | null>(loadPendingOrder)
  const [paymentError, setPaymentError] = useState<string | null>(null)

  let content
  if (pending) {
    content = (
      // Se vuelve a montar si llega el error de abrir Wompi, para mostrarlo
      <PendingPayment
        key={paymentError ?? 'sin-error'}
        order={pending}
        initialError={paymentError}
        onDiscard={() => {
          clearPendingOrder()
          setPending(null)
        }}
      />
    )
  } else if (cart.isPending || (isAuthenticated && profile.isPending)) {
    content = <p className="py-20 text-center text-sm text-ink-muted">Cargando...</p>
  } else if (cart.error || profile.error) {
    content = (
      <p role="alert" className="py-20 text-center text-sm text-danger">
        {(cart.error ?? profile.error)?.message}
      </p>
    )
  } else if (cart.data.items.length === 0) {
    content = <EmptyCheckout />
  } else {
    content = (
      // Al iniciar sesión en medio del checkout se vuelve a empezar con los datos de la cuenta
      <CheckoutFlow
        key={session?.email ?? 'guest'}
        cart={cart.data}
        profile={isAuthenticated ? (profile.data ?? null) : null}
        onOrderCreated={setPending}
        onPaymentError={setPaymentError}
      />
    )
  }

  return (
    <>
      <Seo title="Finalizar compra" noindex />
      <div className="mx-auto max-w-6xl px-4 py-8 md:py-10">
        <h1 className="mb-6 text-sm font-extrabold uppercase tracking-wider">Checkout</h1>
        {content}
      </div>
    </>
  )
}

function EmptyCheckout() {
  return (
    <div className="flex flex-col items-center gap-3 border border-line bg-canvas px-6 py-16 text-center">
      <ShoppingBag size={36} strokeWidth={1} aria-hidden="true" className="text-ink-muted" />
      <p className="text-sm font-bold uppercase tracking-wide">Tu bolsa está vacía</p>
      <p className="text-sm text-ink-muted">Agrega productos para finalizar la compra.</p>
      <Link to="/" className={`${primaryButtonClass} mt-2 max-w-xs text-center`}>
        Seguir comprando
      </Link>
    </div>
  )
}

// ─── Los tres pasos y el resumen ────────────────────────────
interface CheckoutFlowProps {
  cart: Cart
  profile: Profile | null // null = invitado
  onOrderCreated: (order: PendingOrder) => void
  onPaymentError: (message: string) => void // Si la ventana de Wompi no abre (se muestra en el pedido pendiente)
}

type Step = 1 | 2 | 3

function CheckoutFlow({ cart, profile, onOrderCreated, onPaymentError }: CheckoutFlowProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { openLogin } = useAuth()
  const { open: openCart } = useCartUi()
  const threshold = useFreeShippingThreshold()
  const payInWompi = usePayInWompi()

  const isAuthenticated = profile !== null
  const initialBuyer = profile ? buyerValuesFromProfile(profile) : emptyBuyerValues()
  // Con sesión y los datos completos, se empieza directamente en el envío
  const buyerReady = profile !== null && isBuyerComplete(initialBuyer)

  const [buyer, setBuyer] = useState<BuyerFormValues | null>(buyerReady ? initialBuyer : null)
  const [shipping, setShipping] = useState<CheckoutShipping | null>(null)
  const [step, setStep] = useState<Step>(buyerReady ? 2 : 1)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)

  const placeOrder = useMutation({ mutationFn: checkout })

  const statusOf = (target: Step) => {
    if (step === target) return 'open' as const
    const done = target === 1 ? buyer !== null : target === 2 ? shipping !== null : false
    return done ? ('done' as const) : ('locked' as const)
  }

  const handleBuyer = (values: BuyerFormValues) => {
    setBuyer(values)
    setStep(shipping ? 3 : 2)
  }

  const handleShipping = (value: CheckoutShipping) => {
    setShipping(value)
    setStep(3)
  }

  const handlePay = () => {
    if (!buyer || !shipping || !termsAccepted) return
    setPayError(null)

    const comprador = toBuyer(buyer)
    placeOrder.mutate(
      {
        comprador,
        direccionId: shipping.direccionId,
        direccion: shipping.direccionId === null ? shipping.request : null,
        aceptaTerminos: termsAccepted,
      },
      {
        onSuccess: async (result) => {
          const { request } = shipping
          const order: PendingOrder = {
            orderId: result.orderId,
            accessKey: result.accessKey,
            expiresAt: result.payment.expirationTime,
            env: wompiEnvFor(result.payment.publicKey),
            items: cart.items,
            total: cart.total,
            customer: {
              email: comprador.email || profile?.email || '',
              fullName: `${comprador.nombre} ${comprador.apellido}`,
              phoneNumber: comprador.telefono,
              legalId: comprador.documento,
              legalIdType: comprador.tipoDocumento,
            },
            shippingAddress: {
              addressLine1: request.direccionTexto,
              addressLine2: [request.informacionAdicional, request.barrio].filter(Boolean).join(', ') || undefined,
              city: shipping.municipioNombre,
              region: shipping.departamentoNombre,
              name: request.nombreQuienRecibe,
              phoneNumber: comprador.telefono,
            },
          }

          // La bolsa quedó vacía y el perfil cambió: se guarda el pedido para poder reintentar el pago
          savePendingOrder(order)
          onOrderCreated(order)
          queryClient.invalidateQueries({ queryKey: cartKeys.all })
          queryClient.invalidateQueries({ queryKey: profileKeys.all })
          queryClient.invalidateQueries({ queryKey: addressKeys.all })

          // Si la ventana no abre, la vista del pedido pendiente muestra el error y ofrece reintentar
          await payInWompi(order.customer, order.shippingAddress, result.payment).catch((error: unknown) =>
            onPaymentError(error instanceof Error ? error.message : 'No pudimos abrir el pago. Intenta de nuevo.'),
          )
        },
        onError: (error) => setPayError(error.message),
      },
    )
  }

  const backToCart = () => {
    navigate('/')
    openCart()
  }

  const recipient = buyer ? `${buyer.nombre} ${buyer.apellido}`.trim() : ''

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
      <div className="space-y-4">
        <CheckoutStep
          number={1}
          total={3}
          title="Identificación"
          status={statusOf(1)}
          onEdit={() => setStep(1)}
          summary={
            buyer && (
              <>
                <p>{buyer.email}</p>
                <p>
                  {buyer.nombre} {buyer.apellido}
                </p>
                <p>{buyer.telefono}</p>
                {buyer.tipoDocumento && (
                  <p className="text-ink-muted">
                    {TIPO_DOCUMENTO_LABELS[buyer.tipoDocumento]} {buyer.documento}
                  </p>
                )}
              </>
            )
          }
        >
          <BuyerStep
            initialValues={buyer ?? initialBuyer}
            emailLocked={isAuthenticated}
            onSubmit={handleBuyer}
            onLogin={isAuthenticated ? undefined : openLogin}
          />
        </CheckoutStep>

        <CheckoutStep
          number={2}
          total={3}
          title="Envío"
          status={statusOf(2)}
          onEdit={() => setStep(2)}
          summary={
            shipping && (
              <>
                <p>{shipping.request.direccionTexto}</p>
                {(shipping.request.informacionAdicional || shipping.request.barrio) && (
                  <p>{[shipping.request.informacionAdicional, shipping.request.barrio].filter(Boolean).join(', ')}</p>
                )}
                <p>
                  {shipping.municipioNombre}, {shipping.departamentoNombre}
                </p>
                <p className="text-ink-muted">Recibe: {shipping.request.nombreQuienRecibe}</p>
              </>
            )
          }
        >
          <ShippingStep
            isAuthenticated={isAuthenticated}
            defaultRecipient={recipient}
            current={shipping}
            onDone={handleShipping}
          />
        </CheckoutStep>

        <CheckoutStep number={3} total={3} title="Pago" status={statusOf(3)}>
          <PaymentStep />
        </CheckoutStep>
      </div>

      <div className="lg:sticky lg:top-6">
        <OrderSummary
          items={cart.items}
          total={cart.total}
          shippingLabel={shippingLabelFor(cart.total, threshold)}
          termsAccepted={termsAccepted}
          onTermsChange={setTermsAccepted}
          canPay={step === 3 && buyer !== null && shipping !== null}
          isPaying={placeOrder.isPending}
          payError={payError}
          payLabel="Pago seguro"
          onPay={handlePay}
          onBack={backToCart}
        />
      </div>
    </div>
  )
}

// ─── Pedido creado, falta el pago ───────────────────────────
// Se ve si el cliente cerró la ventana de Wompi, si el pago fue rechazado o al recargar
interface PendingPaymentProps {
  order: PendingOrder
  initialError: string | null
  onDiscard: () => void
}

function PendingPayment({ order, initialError, onDiscard }: PendingPaymentProps) {
  const threshold = useFreeShippingThreshold()
  const payInWompi = usePayInWompi()
  const [isOpening, setIsOpening] = useState(false)
  const [error, setError] = useState<string | null>(initialError)
  const [isExpired, setIsExpired] = useState(() => isPendingOrderExpired(order))

  // Al vencer el plazo el backend cancela el pedido: la página lo refleja sin recargar
  useEffect(() => {
    if (isExpired) return
    const timer = setInterval(() => {
      if (isPendingOrderExpired(order)) setIsExpired(true)
    }, 15_000)
    return () => clearInterval(timer)
  }, [order, isExpired])

  const deadline = new Date(order.expiresAt).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })

  // Cada intento pide una referencia nueva: Wompi no deja repetirla
  const payAgain = async () => {
    setIsOpening(true)
    setError(null)
    try {
      const payment = await retryPayment(order.orderId, order.accessKey)
      await payInWompi(order.customer, order.shippingAddress, payment)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos abrir el pago. Intenta de nuevo.')
    } finally {
      setIsOpening(false)
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
      <section className="space-y-4 border border-line bg-canvas px-5 py-6 text-sm leading-relaxed">
        <h2 className="text-xs font-bold uppercase tracking-wider">Pedido #{order.orderId}</h2>
        {isExpired ? (
          <p role="alert">
            <strong>Se terminó el tiempo para pagar.</strong> El pedido se canceló y los productos volvieron a estar
            disponibles. Puedes agregarlos de nuevo a tu bolsa.
          </p>
        ) : (
          <>
            <p>
              Tu pedido está creado y los productos quedaron reservados. <strong>Falta el pago</strong>: toca{' '}
              <strong>Pagar ahora</strong> para abrir la ventana de Wompi.
            </p>
            <p className="bg-info-soft px-4 py-3">
              Tienes hasta las <strong>{deadline}</strong> para pagar. Después, el pedido se cancela y los productos
              se liberan.
            </p>
          </>
        )}
        <div className="text-ink-muted">
          <p>{order.customer.fullName}</p>
          <p>{order.shippingAddress.addressLine1}</p>
          <p>
            {order.shippingAddress.city}, {order.shippingAddress.region}
          </p>
        </div>
        <button type="button" onClick={onDiscard} className="text-xs text-ink-muted underline underline-offset-4 hover:text-ink">
          Volver a la tienda
        </button>
      </section>

      <div className="lg:sticky lg:top-6">
        <OrderSummary
          items={order.items}
          total={order.total}
          shippingLabel={shippingLabelFor(order.total, threshold)}
          termsAccepted
          canPay={!isExpired}
          blockedHint="" // El aviso de vencimiento ya está a la izquierda
          isPaying={isOpening}
          payError={error}
          payLabel="Pagar ahora"
          onPay={payAgain}
        />
      </div>
    </div>
  )
}

export default CheckoutPage
