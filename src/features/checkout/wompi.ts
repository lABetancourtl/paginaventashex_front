import type { PaymentInfo } from './types'

// ─── Widget de Wompi ─────────────────────────────────────────
// Wompi muestra sus propios formularios (tarjeta, PSE, Nequi, Bancolombia...): los datos de pago
// nunca pasan por la tienda. https://docs.wompi.co/docs/colombia/widget-checkout-web/
const WIDGET_SRC = 'https://checkout.wompi.co/widget.js'

export type WompiEnv = 'sandbox' | 'production'

// Las llaves de prueba empiezan por pub_test_
export function wompiEnvFor(publicKey: string): WompiEnv {
  return publicKey.startsWith('pub_test_') ? 'sandbox' : 'production'
}

export interface WompiCustomer {
  email: string
  fullName: string
  phoneNumber: string
  legalId: string
  legalIdType: string
}

export interface WompiShippingAddress {
  addressLine1: string
  addressLine2?: string
  city: string
  region: string
  name: string
  phoneNumber: string
}

export interface WompiTransaction {
  id: string
  status: WompiStatus
  reference: string
}

export type WompiStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR'

interface WidgetCheckoutInstance {
  open: (callback: (result: { transaction?: WompiTransaction }) => void) => void
}

declare global {
  interface Window {
    WidgetCheckout?: new (options: Record<string, unknown>) => WidgetCheckoutInstance
  }
}

let widgetPromise: Promise<void> | null = null

function loadWidget(): Promise<void> {
  if (window.WidgetCheckout) return Promise.resolve()

  widgetPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = WIDGET_SRC
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      widgetPromise = null // Permite reintentar
      script.remove()
      reject(new Error('No se pudo cargar la pasarela de pago. Revisa tu conexión e intenta de nuevo.'))
    }
    document.head.appendChild(script)
  })

  return widgetPromise
}

interface OpenCheckoutOptions {
  payment: PaymentInfo
  customer: WompiCustomer
  shippingAddress: WompiShippingAddress
  redirectUrl: string // Adonde vuelve el cliente en los métodos que salen de la página (PSE, Bancolombia)
  onTransaction: (transaction: WompiTransaction) => void
}

// Abre la ventana de pago. onTransaction se llama cuando Wompi termina una transacción;
// si el cliente cierra la ventana sin pagar, no se llama
export async function openWompiCheckout({
  payment,
  customer,
  shippingAddress,
  redirectUrl,
  onTransaction,
}: OpenCheckoutOptions): Promise<void> {
  await loadWidget()

  if (!window.WidgetCheckout) {
    throw new Error('No se pudo cargar la pasarela de pago. Intenta de nuevo.')
  }

  // Wompi rechaza los campos opcionales que llegan vacíos: solo se envían si tienen valor
  const address: Record<string, string> = {
    addressLine1: shippingAddress.addressLine1,
    country: 'CO',
    city: shippingAddress.city,
    region: shippingAddress.region,
    name: shippingAddress.name,
    phoneNumber: shippingAddress.phoneNumber,
  }
  if (shippingAddress.addressLine2) address.addressLine2 = shippingAddress.addressLine2

  let checkout: WidgetCheckoutInstance
  try {
    checkout = new window.WidgetCheckout({
    currency: payment.currency,
    amountInCents: payment.amountInCents,
    reference: payment.reference,
    publicKey: payment.publicKey,
    signature: { integrity: payment.integritySignature },
    redirectUrl,
    // La configuración viaja al iframe por postMessage y no en la URL: una URL larga con los datos
    // del cliente (fecha, dirección...) la bloquea el firewall de Wompi con un 403 y la ventana
    // se queda cargando. Además así los datos personales no quedan en la URL.
    bootstrapTransport: 'postmessage',
    // Pasada esta hora Wompi no deja pagar (el pedido ya se habrá cancelado).
    // Va tal cual la envía el backend: forma parte de la firma de integridad
    expirationTime: payment.expirationTime,
    customerData: {
      email: customer.email,
      fullName: customer.fullName,
      phoneNumber: customer.phoneNumber,
      phoneNumberPrefix: '+57',
      legalId: customer.legalId,
      legalIdType: customer.legalIdType,
    },
    shippingAddress: address,
    })
  } catch (error) {
    // El widget lanza textos ("Wompi Widget Error: ..."), no objetos Error
    const detail = String(error).replace(/^Wompi Widget Error:\s*/, '').trim()
    throw new Error(`No se pudo abrir la pasarela de pago. ${detail}`.trim())
  }

  checkout.open((result) => {
    if (result.transaction) onTransaction(result.transaction)
  })
}
