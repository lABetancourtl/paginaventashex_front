import { useId, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import FormField from '../../../components/FormField'
import { inputClass, linkButtonClass, primaryButtonClass, readOnlyInputClass } from '../../../components/formStyles'
import { TIPO_DOCUMENTO_LABELS } from '../../profile/types'
import type { TipoDocumento } from '../../profile/types'
import { DOCUMENTO_RULES, sanitizeDocumento } from '../../profile/documento'
import { validateBuyer } from '../buyerForm'
import type { BuyerFormErrors, BuyerFormValues } from '../buyerForm'

interface BuyerStepProps {
  initialValues: BuyerFormValues
  emailLocked: boolean // Con sesión el correo es el de la cuenta
  onSubmit: (values: BuyerFormValues) => void
  onLogin?: () => void // Invitado: entrar a su cuenta para usar sus datos y direcciones
}

const TIPOS = Object.entries(TIPO_DOCUMENTO_LABELS) as [TipoDocumento, string][]

// Paso 1: datos de identificación del comprador
function BuyerStep({ initialValues, emailLocked, onSubmit, onLogin }: BuyerStepProps) {
  const baseId = useId()
  const fieldId = (name: keyof BuyerFormValues) => `${baseId}-${name}`

  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<BuyerFormErrors>({})
  const [submitted, setSubmitted] = useState(false)

  const update = (next: BuyerFormValues) => {
    setValues(next)
    if (submitted) setErrors(validateBuyer(next))
  }

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    // El celular solo admite números; el documento, lo que admita su tipo
    let next = { ...values, [name]: name === 'telefono' ? value.replace(/\D/g, '') : value } as BuyerFormValues
    if (name === 'documento' || name === 'tipoDocumento') {
      next = { ...next, documento: sanitizeDocumento(next.tipoDocumento, next.documento) }
    }
    update(next)
  }

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitted(true)
    const validation = validateBuyer(values)
    setErrors(validation)
    if (Object.keys(validation).length === 0) onSubmit(values)
  }

  const rule = values.tipoDocumento === '' ? null : DOCUMENTO_RULES[values.tipoDocumento]

  const ariaFor = (field: keyof BuyerFormValues) => ({
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${fieldId(field)}-error` : undefined,
  })

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <FormField id={fieldId('email')} label="Correo" required error={errors.email}>
        <input
          id={fieldId('email')}
          name="email"
          type="email"
          value={values.email}
          onChange={handleChange}
          readOnly={emailLocked}
          autoComplete="email"
          maxLength={256}
          placeholder="tucorreo@ejemplo.com"
          className={emailLocked ? readOnlyInputClass : inputClass}
          {...ariaFor('email')}
        />
      </FormField>

      {onLogin && (
        <p className="-mt-2 text-xs text-ink-muted">
          ¿Ya tienes cuenta?{' '}
          <button type="button" onClick={onLogin} className={`${linkButtonClass} text-xs`}>
            Inicia sesión
          </button>{' '}
          para usar tus datos y direcciones guardadas.
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-3">
        <FormField id={fieldId('nombre')} label="Nombre" required error={errors.nombre}>
          <input
            id={fieldId('nombre')}
            name="nombre"
            type="text"
            value={values.nombre}
            onChange={handleChange}
            autoComplete="given-name"
            maxLength={100}
            className={inputClass}
            {...ariaFor('nombre')}
          />
        </FormField>
        <FormField id={fieldId('apellido')} label="Apellido" required error={errors.apellido}>
          <input
            id={fieldId('apellido')}
            name="apellido"
            type="text"
            value={values.apellido}
            onChange={handleChange}
            autoComplete="family-name"
            maxLength={100}
            className={inputClass}
            {...ariaFor('apellido')}
          />
        </FormField>
        <FormField id={fieldId('telefono')} label="Celular" required error={errors.telefono}>
          <input
            id={fieldId('telefono')}
            name="telefono"
            type="tel"
            inputMode="numeric"
            value={values.telefono}
            onChange={handleChange}
            autoComplete="tel-national"
            maxLength={10}
            placeholder="3001234567"
            className={inputClass}
            {...ariaFor('telefono')}
          />
        </FormField>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id={fieldId('tipoDocumento')} label="Tipo de documento" required error={errors.tipoDocumento}>
          <select
            id={fieldId('tipoDocumento')}
            name="tipoDocumento"
            value={values.tipoDocumento}
            onChange={handleChange}
            className={inputClass}
            {...ariaFor('tipoDocumento')}
          >
            <option value="" disabled>
              Elige un tipo de documento
            </option>
            {TIPOS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField
          id={fieldId('documento')}
          label="Número de documento"
          required
          error={errors.documento}
          hint={rule?.hint}
        >
          <input
            id={fieldId('documento')}
            name="documento"
            type="text"
            inputMode={rule && !rule.allowsLetters ? 'numeric' : 'text'}
            autoCapitalize="characters"
            value={values.documento}
            onChange={handleChange}
            maxLength={rule?.maxLength ?? 20}
            placeholder={rule ? `Ej.: ${rule.placeholder}` : 'Elige primero el tipo'}
            className={inputClass}
            {...ariaFor('documento')}
            // Sin error, se lee la ayuda del formato
            aria-describedby={
              errors.documento ? `${fieldId('documento')}-error` : rule ? `${fieldId('documento')}-hint` : undefined
            }
          />
        </FormField>
      </div>

      <div className="flex justify-center pt-1">
        <button type="submit" className={`${primaryButtonClass} sm:w-auto sm:min-w-72`}>
          Ir a envío
        </button>
      </div>
    </form>
  )
}

export default BuyerStep
