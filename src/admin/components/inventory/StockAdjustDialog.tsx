import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { ClipboardCheck } from 'lucide-react'
import { isConcurrencyConflict, useCreateAdjustment } from '../../../features/inventory/hooks/useInventory'
import { digitsOnly } from '../../../features/inventory/movementTypes'
import type { InventoryVariant } from '../../../features/inventory/types'
import AdminDialog, { AdminDialogBody, AdminDialogFooter } from '../AdminDialog'
import AdminField, { AdminInputGroup } from '../AdminField'
import { useAdminToast } from '../../toast/toastContext'
import { adminOutlineButtonClass, adminSolidButtonClass, adminTextFieldClass } from '../../adminStyles'
import { FormAlert, NoteField, StockPreview, VariantSummary } from './InventoryParts'

interface AdjustFormProps {
  variant: InventoryVariant
  onDone: () => void
  onCancel: () => void
  onPendingChange: (pending: boolean) => void
}

function AdjustForm({ variant, onDone, onCancel, onPendingChange }: AdjustFormProps) {
  const baseId = useId()
  const toast = useAdminToast()
  const adjustment = useCreateAdjustment()

  const [realStock, setRealStock] = useState('')
  const [note, setNote] = useState('')

  const next = realStock === '' ? null : Number(realStock)
  const unchanged = next === variant.stock

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (next === null || unchanged) return
    onPendingChange(true)
    adjustment.mutate(
      { variantId: variant.variantId, realStock: next, note: note.trim() },
      {
        onSuccess: (newStock) => {
          toast({ message: `${variant.sku} quedó con ${newStock} und.` })
          onDone()
        },
        onError: (error) => {
          if (isConcurrencyConflict(error)) toast({ tone: 'error', message: error.message })
        },
        onSettled: () => onPendingChange(false),
      },
    )
  }

  const isSaving = adjustment.isPending

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <AdminDialogBody>
        <VariantSummary variant={variant} />

        <AdminField
          look="neutral"
          id={`${baseId}-real`}
          label="Stock contado"
          required
          hint={unchanged ? 'Es igual al stock actual: no hay nada que ajustar.' : 'Las unidades que hay físicamente.'}
        >
          <AdminInputGroup look="neutral" suffix="und.">
            <input
              id={`${baseId}-real`}
              value={realStock}
              onChange={(e) => setRealStock(digitsOnly(e.target.value))}
              inputMode="numeric"
              placeholder={String(variant.stock)}
              autoFocus
              disabled={isSaving}
              className={`${adminTextFieldClass} h-10 pr-12 tabular-nums`}
            />
          </AdminInputGroup>
        </AdminField>

        {/* La diferencia se ve antes de confirmar */}
        <StockPreview current={variant.stock} next={next} />

        <NoteField
          id={`${baseId}-note`}
          value={note}
          onChange={setNote}
          required
          disabled={isSaving}
          placeholder="Ej: Conteo mensual"
        />

        {adjustment.error && <FormAlert>{adjustment.error.message}</FormAlert>}
      </AdminDialogBody>

      <AdminDialogFooter look="neutral">
        <button type="button" onClick={onCancel} disabled={isSaving} className={adminOutlineButtonClass}>
          Cancelar
        </button>
        <button type="submit" disabled={isSaving || next === null || unchanged} className={adminSolidButtonClass}>
          {isSaving ? 'Ajustando...' : 'Confirmar ajuste'}
        </button>
      </AdminDialogFooter>
    </form>
  )
}

interface StockAdjustDialogProps {
  variant: InventoryVariant | null
  onClose: () => void
}

// Deja el stock en el valor contado físicamente
function StockAdjustDialog({ variant, onClose }: StockAdjustDialogProps) {
  const [pending, setPending] = useState(false)

  return (
    <AdminDialog
      open={variant !== null}
      onClose={pending ? () => {} : onClose}
      title="Ajuste por conteo"
      description="Corrige el stock con lo que contaste en la bodega."
      icon={ClipboardCheck}
      iconTone="warning"
      look="neutral"
    >
      {variant && (
        <AdjustForm
          key={variant.variantId}
          variant={variant}
          onDone={onClose}
          onCancel={onClose}
          onPendingChange={setPending}
        />
      )}
    </AdminDialog>
  )
}

export default StockAdjustDialog
