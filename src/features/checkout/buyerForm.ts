import type { Profile, TipoDocumento } from '../profile/types'
import { validateDocumento } from '../profile/documento'
import type { CheckoutBuyer } from './types'

// ─── Modelo del formulario de identificación: todo es texto ──
export interface BuyerFormValues {
  email: string
  nombre: string
  apellido: string
  telefono: string
  tipoDocumento: TipoDocumento | ''
  documento: string
}

export type BuyerFormErrors = Partial<Record<keyof BuyerFormValues, string>>

export function emptyBuyerValues(email = ''): BuyerFormValues {
  return { email, nombre: '', apellido: '', telefono: '', tipoDocumento: '', documento: '' }
}

// Con sesión: lo que ya tiene guardado en su perfil
export function buyerValuesFromProfile(profile: Profile): BuyerFormValues {
  return {
    email: profile.email,
    nombre: profile.nombre ?? '',
    apellido: profile.apellido ?? '',
    telefono: profile.telefono ?? '',
    // Antes del checkout el perfil solo pedía cédula: sin tipo guardado se asume CC
    tipoDocumento: profile.tipoDocumento ?? (profile.documento ? 'CC' : ''),
    documento: profile.documento ?? '',
  }
}

export function toBuyer(values: BuyerFormValues): CheckoutBuyer {
  return {
    email: values.email.trim().toLowerCase(),
    nombre: values.nombre.trim(),
    apellido: values.apellido.trim(),
    telefono: values.telefono.trim(),
    tipoDocumento: values.tipoDocumento as TipoDocumento,
    documento: values.documento.trim(),
  }
}

// ─── Validación (las mismas reglas que el backend) ──────────
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE = /^\d{10}$/

export function validateBuyer(values: BuyerFormValues): BuyerFormErrors {
  const errors: BuyerFormErrors = {}

  if (!EMAIL.test(values.email.trim())) errors.email = 'Escribe un correo válido.'
  if (values.nombre.trim() === '') errors.nombre = 'Escribe tu nombre.'
  if (values.apellido.trim() === '') errors.apellido = 'Escribe tu apellido.'
  if (!PHONE.test(values.telefono.trim())) errors.telefono = 'El celular debe tener 10 dígitos.'
  if (values.tipoDocumento === '') {
    errors.tipoDocumento = 'Elige un tipo de documento.'
  } else {
    const documentoError = validateDocumento(values.tipoDocumento, values.documento)
    if (documentoError) errors.documento = documentoError
  }

  return errors
}

export function isBuyerComplete(values: BuyerFormValues): boolean {
  return Object.keys(validateBuyer(values)).length === 0
}
