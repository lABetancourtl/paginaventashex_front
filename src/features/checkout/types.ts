import type { WompiStatus } from './wompi'
import type { AddressRequest } from '../addresses/types'
import type { TipoDocumento } from '../profile/types'

// Datos de identificación del comprador (paso 1). Body de POST /api/checkout → comprador
export interface CheckoutBuyer {
  email: string
  nombre: string
  apellido: string
  telefono: string
  tipoDocumento: TipoDocumento
  documento: string
}

// Body de POST /api/checkout. Con sesión va direccionId; como invitado, direccion
export interface CheckoutRequest {
  comprador: CheckoutBuyer
  direccionId: number | null
  direccion: AddressRequest | null
  aceptaTerminos: boolean
}

// Datos para abrir el Widget de Wompi (los firma el backend)
export interface PaymentInfo {
  publicKey: string
  reference: string
  amountInCents: number
  currency: string
  integritySignature: string
  expirationTime: string // UTC: hasta cuándo se puede pagar; después el pedido se cancela
}

// El backend consulta la transacción en Wompi y la registra (confirma el pedido si quedó aprobada)
export interface PaymentVerification {
  transactionStatus: WompiStatus
  orderId: number | null
  orderStatus: string | null // 'Confirmado' cuando el pago quedó registrado en la tienda
}

export interface CheckoutResult {
  orderId: number
  accessKey: string // Permite reintentar el pago sin sesión
  payment: PaymentInfo
}

// Dirección de entrega elegida en el paso 2, con los nombres para mostrarla
export interface CheckoutShipping {
  direccionId: number | null // Con sesión: dirección guardada en la cuenta
  request: AddressRequest
  departamentoNombre: string
  municipioNombre: string
}
