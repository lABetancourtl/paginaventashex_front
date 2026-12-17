import type { TipoDocumento } from './types'

// ─── Formato del número según el tipo de documento ──────────
// Las mismas reglas están en el backend (Identity/Domain/DocumentoRules.cs):
// si cambian aquí, hay que cambiarlas allá
interface DocumentoRule {
  pattern: RegExp
  allowsLetters: boolean
  maxLength: number
  placeholder: string
  hint: string
  error: string
}

export const DOCUMENTO_RULES: Record<TipoDocumento, DocumentoRule> = {
  CC: {
    pattern: /^\d{6,10}$/,
    allowsLetters: false,
    maxLength: 10,
    placeholder: '1094000000',
    hint: 'Entre 6 y 10 números, sin puntos.',
    error: 'La cédula de ciudadanía debe tener entre 6 y 10 números.',
  },
  CE: {
    pattern: /^[A-Za-z0-9]{6,12}$/,
    allowsLetters: true,
    maxLength: 12,
    placeholder: 'E123456',
    hint: 'Entre 6 y 12 letras o números.',
    error: 'La cédula de extranjería debe tener entre 6 y 12 letras o números.',
  },
  TI: {
    pattern: /^\d{10,11}$/,
    allowsLetters: false,
    maxLength: 11,
    placeholder: '1094000000',
    hint: '10 u 11 números, sin puntos.',
    error: 'La tarjeta de identidad debe tener 10 u 11 números.',
  },
  PP: {
    pattern: /^[A-Za-z0-9]{5,20}$/,
    allowsLetters: true,
    maxLength: 20,
    placeholder: 'AB123456',
    hint: 'Entre 5 y 20 letras o números.',
    error: 'El pasaporte debe tener entre 5 y 20 letras o números.',
  },
  NIT: {
    pattern: /^\d{9,10}$/,
    allowsLetters: false,
    maxLength: 10,
    placeholder: '9001234567',
    hint: '9 o 10 números, con el dígito de verificación y sin guion.',
    error: 'El NIT debe tener 9 o 10 números (con el dígito de verificación, sin guion).',
  },
}

// Mientras escribe: solo números, o letras y números (en mayúscula) según el tipo.
// Sin tipo elegido se dejan letras y números, para no borrar nada antes de elegirlo
export function sanitizeDocumento(tipo: TipoDocumento | '', value: string): string {
  if (tipo !== '' && !DOCUMENTO_RULES[tipo].allowsLetters) return value.replace(/\D/g, '')
  return value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
}

// Mensaje de error, o undefined si el número corresponde al tipo
export function validateDocumento(tipo: TipoDocumento | '', value: string): string | undefined {
  const documento = value.trim()
  if (tipo === '') return 'Elige el tipo de documento.'
  if (documento === '') return 'Escribe el número de documento.'
  return DOCUMENTO_RULES[tipo].pattern.test(documento) ? undefined : DOCUMENTO_RULES[tipo].error
}
