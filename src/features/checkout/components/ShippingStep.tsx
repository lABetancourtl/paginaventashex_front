import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import AddressForm from '../../addresses/components/AddressForm'
import { emptyAddressFormValues, toAddressFormValues } from '../../addresses/addressForm'
import { useAddresses } from '../../addresses/hooks/useAddresses'
import { useCreateAddress, useUpdateAddress } from '../../addresses/hooks/useAddressMutations'
import type { Address, AddressRequest } from '../../addresses/types'
import { linkButtonClass, primaryButtonClass } from '../../../components/formStyles'
import { requestToFormValues, resolveAddressNames } from '../addressNames'
import type { CheckoutShipping } from '../types'

interface ShippingStepProps {
  isAuthenticated: boolean
  defaultRecipient: string // Nombre del comprador, para "Nombre de quien recibe"
  current: CheckoutShipping | null
  onDone: (shipping: CheckoutShipping) => void
}

const notice = (
  <p className="mb-5 text-sm text-ink-muted">Para evitar novedades en la entrega, verifica muy bien tus datos.</p>
)

// Paso 2: dirección de entrega
function ShippingStep(props: ShippingStepProps) {
  return props.isAuthenticated ? <SavedAddresses {...props} /> : <GuestAddress {...props} />
}

// ─── Invitado: diligencia la dirección ──────────────────────
function GuestAddress({ defaultRecipient, current, onDone }: ShippingStepProps) {
  const queryClient = useQueryClient()
  const [isResolving, setIsResolving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (request: AddressRequest) => {
    setIsResolving(true)
    setError(null)
    try {
      const names = await resolveAddressNames(queryClient, request)
      onDone({ direccionId: null, request, ...names })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos validar la dirección. Intenta de nuevo.')
    } finally {
      setIsResolving(false)
    }
  }

  return (
    <>
      {notice}
      <AddressForm
        initialValues={
          current && current.direccionId === null
            ? requestToFormValues(current.request)
            : emptyAddressFormValues(defaultRecipient)
        }
        submitLabel="Ir a pago"
        isSaving={isResolving}
        serverError={error}
        onSubmit={handleSubmit}
      />
    </>
  )
}

// ─── Con sesión: elige, edita o agrega una dirección de su cuenta ─
type Mode = { kind: 'list' } | { kind: 'edit'; address: Address } | { kind: 'new' }

function toShipping(address: Address): CheckoutShipping {
  return {
    direccionId: address.id,
    request: {
      departamentoCodigo: address.departamentoCodigo,
      municipioCodigo: address.municipioCodigo,
      direccionTexto: address.direccionTexto,
      informacionAdicional: address.informacionAdicional,
      barrio: address.barrio,
      nombreQuienRecibe: address.nombreQuienRecibe,
    },
    departamentoNombre: address.departamentoNombre,
    municipioNombre: address.municipioNombre,
  }
}

function SavedAddresses({ defaultRecipient, current, onDone }: ShippingStepProps) {
  const addresses = useAddresses()
  const createAddress = useCreateAddress()
  const updateAddress = useUpdateAddress()

  const [mode, setMode] = useState<Mode>({ kind: 'list' })
  const [chosenId, setChosenId] = useState<number | null>(current?.direccionId ?? null)

  if (addresses.isPending) {
    return <p className="text-sm text-ink-muted">Cargando tus direcciones...</p>
  }

  if (addresses.error) {
    return (
      <div role="alert" className="space-y-2 text-sm">
        <p className="text-danger">{addresses.error.message}</p>
        <button type="button" onClick={() => addresses.refetch()} className={linkButtonClass}>
          Reintentar
        </button>
      </div>
    )
  }

  const list = addresses.data
  // Por defecto, la principal (la lista ya viene con la principal primero)
  const selected = list.find((address) => address.id === chosenId) ?? list[0] ?? null

  const backToList = (id: number) => {
    setChosenId(id)
    setMode({ kind: 'list' })
  }

  // Sin direcciones guardadas: directo al formulario
  if (mode.kind === 'new' || list.length === 0) {
    return (
      <>
        {notice}
        <p className="mb-4 text-sm font-bold">Nueva dirección</p>
        <AddressForm
          initialValues={emptyAddressFormValues(defaultRecipient)}
          submitLabel="Guardar dirección"
          isSaving={createAddress.isPending}
          serverError={createAddress.error?.message ?? null}
          onSubmit={(request) => createAddress.mutate(request, { onSuccess: backToList })}
        />
        {list.length > 0 && (
          <button
            type="button"
            onClick={() => {
              createAddress.reset()
              setMode({ kind: 'list' })
            }}
            className={`${linkButtonClass} mt-4`}
          >
            Cancelar
          </button>
        )}
      </>
    )
  }

  if (mode.kind === 'edit') {
    const { address } = mode
    return (
      <>
        {notice}
        <p className="mb-4 text-sm font-bold">Editar dirección</p>
        <AddressForm
          initialValues={toAddressFormValues(address)}
          submitLabel="Guardar cambios"
          isSaving={updateAddress.isPending}
          serverError={updateAddress.error?.message ?? null}
          onSubmit={(request) =>
            updateAddress.mutate({ id: address.id, request }, { onSuccess: () => backToList(address.id) })
          }
        />
        <button
          type="button"
          onClick={() => {
            updateAddress.reset()
            setMode({ kind: 'list' })
          }}
          className={`${linkButtonClass} mt-4`}
        >
          Cancelar
        </button>
      </>
    )
  }

  return (
    <>
      {notice}
      <fieldset className="space-y-3">
        <legend className="mb-3 text-sm font-bold">¿A dónde enviamos tu pedido?</legend>
        {list.map((address) => {
          const isSelected = selected?.id === address.id
          const details = [address.informacionAdicional, address.barrio].filter(Boolean).join(', ')
          return (
            <div
              key={address.id}
              className={`flex items-start gap-3 border p-4 transition-colors ${
                isSelected ? 'border-ink bg-cart-chrome' : 'border-line'
              }`}
            >
              <input
                id={`address-${address.id}`}
                type="radio"
                name="checkout-address"
                checked={isSelected}
                onChange={() => setChosenId(address.id)}
                className="mt-1 size-4 shrink-0 accent-footer"
              />
              <label htmlFor={`address-${address.id}`} className="min-w-0 flex-1 cursor-pointer text-sm leading-relaxed">
                <span className="block font-bold">
                  {address.direccionTexto}
                  {address.esPrincipal && (
                    <span className="ml-2 align-middle text-[0.625rem] font-bold uppercase tracking-wide text-ink-muted">
                      Principal
                    </span>
                  )}
                </span>
                {details && <span className="block">{details}</span>}
                <span className="block">
                  {address.municipioNombre}, {address.departamentoNombre}
                </span>
                <span className="block text-ink-muted">Recibe: {address.nombreQuienRecibe}</span>
              </label>
              <button
                type="button"
                onClick={() => setMode({ kind: 'edit', address })}
                aria-label={`Editar la dirección ${address.direccionTexto}`}
                className={`${linkButtonClass} shrink-0 text-xs`}
              >
                Editar
              </button>
            </div>
          )
        })}
      </fieldset>

      <button
        type="button"
        onClick={() => setMode({ kind: 'new' })}
        className="mt-4 flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
      >
        <Plus size={16} strokeWidth={2} aria-hidden="true" />
        Agregar otra dirección
      </button>

      <div className="mt-6 flex justify-center">
        <button
          type="button"
          disabled={!selected}
          onClick={() => selected && onDone(toShipping(selected))}
          className={`${primaryButtonClass} sm:w-auto sm:min-w-72`}
        >
          Ir a pago
        </button>
      </div>
    </>
  )
}

export default ShippingStep
