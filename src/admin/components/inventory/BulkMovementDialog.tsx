import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Check, ClipboardList, Layers, Plus, Trash2 } from 'lucide-react'
import {
  isConcurrencyConflict,
  useCreateMovement,
  useInventoryVariants,
} from '../../../features/inventory/hooks/useInventory'
import { digitsOnly, isOutgoing, MANUAL_MOVEMENT_TYPES, MOVEMENT_TYPES, variantLabel } from '../../../features/inventory/movementTypes'
import { getAllProductVariants } from '../../../features/inventory/services/inventoryService'
import type { InventoryVariant, ManualMovementType } from '../../../features/inventory/types'
import AdminDialog, { AdminDialogBody, AdminDialogFooter } from '../AdminDialog'
import { ColorDot } from '../ProductVariantsManager'
import { useAdminToast } from '../../toast/toastContext'
import {
  adminIconButtonClass,
  adminOutlineButtonClass,
  adminSmallButtonClass,
  adminSolidButtonClass,
  adminTextFieldClass,
} from '../../adminStyles'
import AdminSearchInput from './AdminSearchInput'
import { FormAlert, NoteField } from './InventoryParts'

interface Line {
  variant: InventoryVariant
  quantity: string
}

// Agrupa los resultados de búsqueda por producto, en el orden en que llegan
function groupByProduct(items: InventoryVariant[]) {
  const groups = new Map<number, { productId: number; productName: string; variants: InventoryVariant[] }>()
  for (const item of items) {
    const group = groups.get(item.productId) ?? { productId: item.productId, productName: item.productName, variants: [] }
    group.variants.push(item)
    groups.set(item.productId, group)
  }
  return [...groups.values()]
}

// ─── Buscador para agregar líneas ───────────────────────────
interface VariantPickerProps {
  addedIds: Set<number>
  onAdd: (variants: InventoryVariant[]) => void
  disabled: boolean
}

function VariantPicker({ addedIds, onAdd, disabled }: VariantPickerProps) {
  const [search, setSearch] = useState('')
  const [loadingProduct, setLoadingProduct] = useState<number | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const results = useInventoryVariants({ search, page: 1 }, search.length >= 2)

  // "Llegó surtido de la Polo en todas las tallas": se cargan todas sus variantes
  const addWholeProduct = async (productId: number) => {
    setLoadingProduct(productId)
    setLoadError(null)
    try {
      onAdd(await getAllProductVariants(productId))
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'No se pudieron cargar las variantes.')
    } finally {
      setLoadingProduct(null)
    }
  }

  const groups = results.data ? groupByProduct(results.data.items) : []

  return (
    <div className="space-y-2">
      <AdminSearchInput
        value={search}
        onChange={setSearch}
        label="Buscar variantes"
        placeholder="Buscar producto o SKU para agregar"
        autoFocus
      />

      {search.length >= 2 && (
        <div className="max-h-64 overflow-y-auto rounded-[10px] border border-admin-row-line">
          {results.isPending ? (
            <p className="px-3 py-3 text-sm text-admin-gray-500">Buscando…</p>
          ) : results.error ? (
            <p className="px-3 py-3 text-sm text-admin-danger">{results.error.message}</p>
          ) : groups.length === 0 ? (
            <p className="px-3 py-3 text-sm text-admin-gray-500">Ninguna variante coincide con “{search}”.</p>
          ) : (
            groups.map((group) => (
              <div key={group.productId} className="border-b border-admin-row-line last:border-b-0">
                <div className="flex items-center gap-2 bg-admin-bg px-3 py-2">
                  <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-admin-ink">{group.productName}</p>
                  <button
                    type="button"
                    onClick={() => addWholeProduct(group.productId)}
                    disabled={disabled || loadingProduct !== null}
                    className={adminSmallButtonClass}
                  >
                    <Layers size={13} strokeWidth={1.75} aria-hidden="true" />
                    {loadingProduct === group.productId ? 'Cargando…' : 'Todas las variantes'}
                  </button>
                </div>
                <ul>
                  {group.variants.map((variant) => {
                    const added = addedIds.has(variant.variantId)
                    return (
                      <li key={variant.variantId}>
                        <button
                          type="button"
                          onClick={() => onAdd([variant])}
                          disabled={disabled || added}
                          className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-admin-hover disabled:cursor-default disabled:hover:bg-transparent"
                        >
                          <ColorDot hex={variant.colorHexCode} size="size-3.5" />
                          <span className="min-w-0 flex-1 truncate text-admin-ink">{variantLabel(variant)}</span>
                          <span className="hidden font-mono text-xs text-admin-gray-500 sm:inline">{variant.sku}</span>
                          <span className="w-14 text-right text-xs tabular-nums text-admin-gray-600">{variant.stock} und.</span>
                          {added ? (
                            <Check size={15} strokeWidth={2} aria-label="Ya agregada" className="text-admin-green-ink" />
                          ) : (
                            <Plus size={15} strokeWidth={2} aria-label="Agregar" className="text-admin-gray-500" />
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))
          )}
        </div>
      )}
      {loadError && <p className="text-xs font-medium text-admin-danger">{loadError}</p>}
    </div>
  )
}

// ─── Formulario ─────────────────────────────────────────────
interface BulkFormProps {
  initialVariants: InventoryVariant[]
  onDone: () => void
  onCancel: () => void
  onPendingChange: (pending: boolean) => void
}

function BulkForm({ initialVariants, onDone, onCancel, onPendingChange }: BulkFormProps) {
  const baseId = useId()
  const toast = useAdminToast()
  const movement = useCreateMovement()

  const [type, setType] = useState<ManualMovementType>('Restock')
  const [lines, setLines] = useState<Line[]>(() => initialVariants.map((variant) => ({ variant, quantity: '' })))
  const [note, setNote] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  const outgoing = isOutgoing(type)
  const addedIds = new Set(lines.map((line) => line.variant.variantId))

  const addVariants = (variants: InventoryVariant[]) =>
    setLines((prev) => {
      const ids = new Set(prev.map((line) => line.variant.variantId))
      const fresh = variants.filter((variant) => !ids.has(variant.variantId))
      return [...prev, ...fresh.map((variant) => ({ variant, quantity: '' }))]
    })

  const setQuantity = (variantId: number, quantity: string) =>
    setLines((prev) => prev.map((line) => (line.variant.variantId === variantId ? { ...line, quantity } : line)))

  const removeLine = (variantId: number) =>
    setLines((prev) => prev.filter((line) => line.variant.variantId !== variantId))

  // Tras un 409 el stock de las líneas puede estar viejo: se vuelve a pedir
  const refreshLines = async () => {
    const productIds = [...new Set(lines.map((line) => line.variant.productId))]
    try {
      const fresh = (await Promise.all(productIds.map(getAllProductVariants))).flat()
      const byId = new Map(fresh.map((variant) => [variant.variantId, variant]))
      setLines((prev) => prev.map((line) => ({ ...line, variant: byId.get(line.variant.variantId) ?? line.variant })))
    } catch {
      // Si falla, el backend volverá a validar al reintentar
    }
  }

  const toSend = lines.filter((line) => Number(line.quantity) > 0)
  const totalUnits = toSend.reduce((sum, line) => sum + Number(line.quantity), 0)

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (toSend.length === 0) {
      setLocalError('Escribe la cantidad de al menos una variante.')
      return
    }
    setLocalError(null)
    onPendingChange(true)
    movement.mutate(
      {
        type,
        note: note.trim() || null,
        items: toSend.map((line) => ({ variantId: line.variant.variantId, quantity: Number(line.quantity) })),
      },
      {
        onSuccess: (moved) => {
          toast({
            message: `${MOVEMENT_TYPES[type].label}: ${totalUnits} und. en ${moved} ${moved === 1 ? 'variante' : 'variantes'}.`,
          })
          onDone()
        },
        onError: (error) => {
          if (isConcurrencyConflict(error)) {
            toast({ tone: 'error', message: error.message })
            refreshLines()
          }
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
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-admin-ink">Tipo de movimiento</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MANUAL_MOVEMENT_TYPES.map((value) => (
              <label
                key={value}
                className={`flex min-h-10 cursor-pointer items-center justify-center rounded-[9px] border px-2.5 py-1.5 text-center text-[13px] font-medium leading-tight transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-admin-accent ${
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
          <p className="mt-1.5 text-xs text-admin-gray-500">
            {outgoing ? 'Resta las unidades del stock.' : 'Suma las unidades al stock.'}
          </p>
        </fieldset>

        <VariantPicker addedIds={addedIds} onAdd={addVariants} disabled={isSaving} />

        {/* Líneas: cantidad y stock resultante */}
        {lines.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-admin-gray-200 px-4 py-6 text-center text-sm text-admin-gray-500">
            Busca un producto o SKU para agregar variantes.
          </p>
        ) : (
          <ul className="divide-y divide-admin-row-line rounded-[10px] border border-admin-row-line">
            {lines.map(({ variant, quantity }) => {
              const amount = Number(quantity) || 0
              const result = variant.stock + (outgoing ? -amount : amount)
              const exceeds = outgoing && amount > variant.stock
              const inputId = `${baseId}-qty-${variant.variantId}`
              return (
                <li key={variant.variantId} className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 ${exceeds ? 'bg-admin-danger-soft/60' : ''}`}>
                  <div className="flex min-w-0 flex-[1_1_220px] items-center gap-2.5">
                    <ColorDot hex={variant.colorHexCode} size="size-4" />
                    <div className="min-w-0">
                      <label htmlFor={inputId} className="block truncate text-sm font-medium text-admin-ink">
                        {variant.productName}
                      </label>
                      <p className="truncate text-xs text-admin-gray-600">
                        {variantLabel(variant)} · <span className="font-mono">{variant.sku}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="w-16 text-right text-xs text-admin-gray-500">
                      Stock <span className="font-semibold tabular-nums text-admin-ink">{variant.stock}</span>
                    </span>
                    <input
                      id={inputId}
                      value={quantity}
                      onChange={(e) => setQuantity(variant.variantId, digitsOnly(e.target.value))}
                      inputMode="numeric"
                      placeholder="0"
                      disabled={isSaving}
                      aria-invalid={exceeds ? true : undefined}
                      aria-label={`Cantidad de ${variant.sku}`}
                      className={`${adminTextFieldClass} h-9 w-20 text-right tabular-nums`}
                    />
                    <span
                      className={`w-14 text-sm font-semibold tabular-nums ${
                        exceeds ? 'text-admin-danger' : amount > 0 ? 'text-admin-ink' : 'text-admin-gray-400'
                      }`}
                      title="Stock resultante"
                    >
                      → {result}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeLine(variant.variantId)}
                      disabled={isSaving}
                      aria-label={`Quitar ${variant.sku}`}
                      className={adminIconButtonClass}
                    >
                      <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                  {exceeds && (
                    <p className="w-full text-xs font-medium text-admin-danger">
                      Supera el stock: solo hay {variant.stock} und.
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        <NoteField
          id={`${baseId}-note`}
          value={note}
          onChange={setNote}
          required={outgoing}
          disabled={isSaving}
          placeholder={outgoing ? 'Ej: llegaron con defectos de fábrica' : 'Ej: Proveedor X, factura 123'}
        />

        {error && <FormAlert>{error}</FormAlert>}
      </AdminDialogBody>

      <AdminDialogFooter
        look="neutral"
        start={
          toSend.length > 0
            ? `${totalUnits} und. en ${toSend.length} ${toSend.length === 1 ? 'variante' : 'variantes'}`
            : undefined
        }
      >
        <button type="button" onClick={onCancel} disabled={isSaving} className={adminOutlineButtonClass}>
          Cancelar
        </button>
        <button type="submit" disabled={isSaving || toSend.length === 0} className={adminSolidButtonClass}>
          {isSaving ? 'Guardando...' : 'Registrar movimiento'}
        </button>
      </AdminDialogFooter>
    </form>
  )
}

// ─── El modal ───────────────────────────────────────────────
interface BulkMovementDialogProps {
  open: boolean
  initialVariants: InventoryVariant[] // Las seleccionadas en la tabla
  onClose: () => void
  onDone: () => void
}

// Registrar una entrada o baja de varias variantes en una sola operación
function BulkMovementDialog({ open, initialVariants, onClose, onDone }: BulkMovementDialogProps) {
  const [pending, setPending] = useState(false)
  // Cada apertura empieza de cero
  const [openCount, setOpenCount] = useState(0)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setOpenCount((count) => count + 1)
  }

  return (
    <AdminDialog
      open={open}
      onClose={pending ? () => {} : onClose}
      title="Registrar movimiento"
      description="Entradas o bajas de varias variantes a la vez. Si una línea falla, no se guarda ninguna."
      icon={ClipboardList}
      size="lg"
      look="neutral"
    >
      {open && (
        <BulkForm
          key={openCount}
          initialVariants={initialVariants}
          onDone={onDone}
          onCancel={onClose}
          onPendingChange={setPending}
        />
      )}
    </AdminDialog>
  )
}

export default BulkMovementDialog
