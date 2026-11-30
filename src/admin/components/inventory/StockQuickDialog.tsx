import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { PackageMinus, PackagePlus } from 'lucide-react'
import { isConcurrencyConflict, useCreateMovement } from '../../../features/inventory/hooks/useInventory'
import { digitsOnly, MOVEMENT_TYPES } from '../../../features/inventory/movementTypes'
import type { InventoryVariant, ManualMovementType } from '../../../features/inventory/types'
import AdminDialog, { AdminDialogBody, AdminDialogFooter } from '../AdminDialog'
import AdminField, { AdminInputGroup } from '../AdminField'
import { useAdminToast } from '../../toast/toastContext'
import { adminOutlineButtonClass, adminSolidButtonClass, adminTextFieldClass } from '../../adminStyles'
import { FormAlert, NoteField, StockPreview, VariantSummary } from './InventoryParts'

export type QuickMode = 'in' | 'out'

const OUT_TYPES: ManualMovementType[] = ['Damage', 'Loss']

interface QuickFormProps {
  mode: QuickMode
  variant: InventoryVariant
  onDone: () => void
  onCancel: () => void
  onPendingChange: (pending: boolean) => void
}

function QuickForm({ mode, variant, onDone, onCancel, onPendingChange }: QuickFormProps) {
  const baseId = useId()
  const toast = useAdminToast()
  const movement = useCreateMovement()

  const [type, setType] = useState<ManualMovementType>(mode === 'in' ? 'Restock' : 'Damage')
  const [quantity, setQuantity] = useState('')
  const [note, setNote] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  const isOut = mode === 'out'
  const amount = quantity === '' ? null : Number(quantity)
  const next = amount === null ? null : variant.stock + (isOut ? -amount : amount)
  const exceeds = isOut && amount !== null && amount > variant.stock

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!amount) {
      setLocalError('Escribe una cantidad mayor que 0.')
      return
    }
    setLocalError(null)
    onPendingChange(true)
    movement.mutate(
      { type, note: note.trim() || null, items: [{ variantId: variant.variantId, quantity: amount }] },
      {
        onSuccess: () => {
          toast({
            message: isOut
              ? `Se dieron de baja ${amount} und. de ${variant.sku}.`
              : `Entraron ${amount} und. de ${variant.sku}.`,
          })
          onDone()
        },
        onError: (error) => {
          // 409: los datos se recargan solos; el admin revisa y vuelve a intentar
          if (isConcurrencyConflict(error)) toast({ tone: 'error', message: error.message })
        },
        onSettled: () => onPendingChange(false),
      },
    )
  }

  const isSaving = movement.isPending
  const error = localError ?? movement.error?.message ?? null

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <AdminDialogBody>
        <VariantSummary variant={variant} />

        {isOut && (
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium text-admin-ink">Motivo</legend>
            <div className="grid grid-cols-2 gap-2">
              {OUT_TYPES.map((value) => (
                <label
                  key={value}
                  className={`flex h-10 cursor-pointer items-center justify-center rounded-[9px] border px-3 text-[13px] font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-admin-accent ${
                    type === value
                      ? 'border-admin-ink bg-admin-ink text-admin-on-ink'
                      : 'border-admin-gray-200 bg-admin-surface text-admin-gray-700 hover:border-admin-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name={`${baseId}-type`}
                    checked={type === value}
                    onChange={() => setType(value)}
                    disabled={isSaving}
                    className="sr-only"
                  />
                  {MOVEMENT_TYPES[value].label}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <AdminField
          look="neutral"
          id={`${baseId}-qty`}
          label={isOut ? 'Unidades a dar de baja' : 'Unidades que entran'}
          required
          error={exceeds ? `Solo hay ${variant.stock} und. en stock.` : undefined}
        >
          <AdminInputGroup look="neutral" suffix="und.">
            <input
              id={`${baseId}-qty`}
              value={quantity}
              onChange={(e) => setQuantity(digitsOnly(e.target.value))}
              inputMode="numeric"
              placeholder="0"
              autoFocus
              disabled={isSaving}
              aria-invalid={exceeds ? true : undefined}
              className={`${adminTextFieldClass} h-10 pr-12 tabular-nums`}
            />
          </AdminInputGroup>
        </AdminField>

        <StockPreview current={variant.stock} next={next} />

        <NoteField
          id={`${baseId}-note`}
          value={note}
          onChange={setNote}
          required={isOut}
          disabled={isSaving}
          placeholder={isOut ? 'Ej: costura rota, mancha' : 'Ej: Proveedor X, factura 123'}
        />

        {error && <FormAlert>{error}</FormAlert>}
      </AdminDialogBody>

      <AdminDialogFooter look="neutral">
        <button type="button" onClick={onCancel} disabled={isSaving} className={adminOutlineButtonClass}>
          Cancelar
        </button>
        <button type="submit" disabled={isSaving} className={adminSolidButtonClass}>
          {isSaving ? 'Guardando...' : isOut ? 'Registrar baja' : 'Registrar entrada'}
        </button>
      </AdminDialogFooter>
    </form>
  )
}

interface StockQuickDialogProps {
  state: { mode: QuickMode; variant: InventoryVariant } | null
  onClose: () => void
}

// Entrada rápida (+) o baja (−) de una sola variante
function StockQuickDialog({ state, onClose }: StockQuickDialogProps) {
  const [pending, setPending] = useState(false)
  const isOut = state?.mode === 'out'

  return (
    <AdminDialog
      open={state !== null}
      onClose={pending ? () => {} : onClose}
      title={isOut ? 'Registrar baja' : 'Entrada de surtido'}
      description={isOut ? 'Unidades que salen por desperfecto, pérdida o robo.' : 'Unidades nuevas que llegan a la tienda.'}
      icon={isOut ? PackageMinus : PackagePlus}
      iconTone={isOut ? 'danger' : 'accent'}
      look="neutral"
    >
      {state && (
        <QuickForm
          key={`${state.mode}-${state.variant.variantId}`}
          mode={state.mode}
          variant={state.variant}
          onDone={onClose}
          onCancel={onClose}
          onPendingChange={setPending}
        />
      )}
    </AdminDialog>
  )
}

export default StockQuickDialog
