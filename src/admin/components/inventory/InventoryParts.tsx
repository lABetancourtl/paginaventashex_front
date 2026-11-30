import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { MAX_NOTE_LENGTH, MOVEMENT_TYPES, stockLevel, variantLabel } from '../../../features/inventory/movementTypes'
import type { InventoryVariant, StockMovementType } from '../../../features/inventory/types'
import StatusBadge from '../StatusBadge'
import AdminField from '../AdminField'
import { ColorDot } from '../ProductVariantsManager'
import { adminTextFieldClass } from '../../adminStyles'

// ─── Badge del tipo de movimiento ────────────────────────────
export function MovementTypeBadge({ type }: { type: StockMovementType }) {
  const info = MOVEMENT_TYPES[type] ?? { label: type, tone: 'neutral' as const }
  return <StatusBadge tone={info.tone}>{info.label}</StatusBadge>
}

// ─── Cantidad con signo: +20 en verde, −3 en rojo ───────────
export function SignedQuantity({ value, className = '' }: { value: number; className?: string }) {
  const color = value > 0 ? 'text-admin-green-ink' : value < 0 ? 'text-admin-danger' : 'text-admin-gray-500'
  const text = value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0'
  return <span className={`font-semibold tabular-nums ${color} ${className}`}>{text}</span>
}

// ─── Stock con aviso de "Agotado" o "Poco stock" ─────────────
export function StockValue({ variant }: { variant: Pick<InventoryVariant, 'stock'> }) {
  const level = stockLevel(variant)
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span
        className={`text-sm font-semibold tabular-nums ${
          level === 'out' ? 'text-admin-danger' : level === 'low' ? 'text-admin-warning-ink' : 'text-admin-ink'
        }`}
      >
        {variant.stock}
      </span>
      {level === 'out' && <StatusBadge tone="danger">Agotado</StatusBadge>}
      {level === 'low' && <StatusBadge tone="warning">Poco stock</StatusBadge>}
    </span>
  )
}

// ─── Resumen de la variante dentro de los diálogos ───────────
export function VariantSummary({ variant, aside }: { variant: InventoryVariant; aside?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-[10px] bg-admin-bg px-4 py-3">
      {variant.colorName !== null && <ColorDot hex={variant.colorHexCode} size="size-7" />}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-admin-ink">{variant.productName}</p>
        <p className="truncate text-xs text-admin-gray-600">
          {variantLabel(variant)} · <span className="font-mono">{variant.sku}</span>
        </p>
      </div>
      {aside}
    </div>
  )
}

// ─── Fila "Stock actual → resultante" ───────────────────────
export function StockPreview({ current, next }: { current: number; next: number | null }) {
  return (
    <dl className="grid grid-cols-3 gap-2 rounded-[10px] border border-admin-row-line px-4 py-3 text-center">
      <div>
        <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-admin-gray-500">Actual</dt>
        <dd className="mt-0.5 text-lg font-semibold tabular-nums text-admin-ink">{current}</dd>
      </div>
      <div>
        <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-admin-gray-500">Diferencia</dt>
        <dd className="mt-0.5 text-lg">
          {next === null ? <span className="text-admin-gray-400">—</span> : <SignedQuantity value={next - current} />}
        </dd>
      </div>
      <div>
        <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-admin-gray-500">Resultante</dt>
        <dd
          className={`mt-0.5 text-lg font-semibold tabular-nums ${
            next === null ? 'text-admin-gray-400' : next < 0 ? 'text-admin-danger' : 'text-admin-ink'
          }`}
        >
          {next === null ? '—' : next}
        </dd>
      </div>
    </dl>
  )
}

// ─── Nota del movimiento ─────────────────────────────────────
interface NoteFieldProps {
  id: string
  value: string
  onChange: (value: string) => void
  required: boolean
  disabled?: boolean
  placeholder?: string
}

export function NoteField({ id, value, onChange, required, disabled, placeholder }: NoteFieldProps) {
  return (
    <AdminField
      look="neutral"
      id={id}
      label="Nota"
      required={required}
      aside={`${value.length}/${MAX_NOTE_LENGTH}`}
      hint={required ? 'Obligatoria: explica qué pasó con estas unidades.' : 'Opcional. Ej: proveedor y número de factura.'}
    >
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={MAX_NOTE_LENGTH}
        rows={2}
        disabled={disabled}
        placeholder={placeholder}
        className={`${adminTextFieldClass} resize-y py-2.5`}
      />
    </AdminField>
  )
}

// ─── Mensaje de error del backend dentro de un diálogo ───────
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-[10px] border border-admin-danger-line bg-admin-danger-soft px-3 py-2.5 text-sm text-admin-danger"
    >
      {children}
    </p>
  )
}

// ─── Pastilla de un filtro que llega por URL (ej: "Producto: Polo") ─
export function FilterChip({ children, onRemove }: { children: ReactNode; onRemove: () => void }) {
  return (
    <span className="inline-flex h-[38px] shrink-0 items-center gap-1.5 rounded-[9px] border border-admin-accent-line bg-admin-accent-soft pl-3 pr-1.5 text-[13px] font-medium text-admin-accent">
      <span className="max-w-56 truncate">{children}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Quitar filtro"
        className="flex size-6 items-center justify-center rounded-md hover:bg-admin-accent/10"
      >
        <X size={13} strokeWidth={2} aria-hidden="true" />
      </button>
    </span>
  )
}
