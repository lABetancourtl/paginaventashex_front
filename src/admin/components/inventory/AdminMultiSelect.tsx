import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react'
import { Check, ChevronDown, X } from 'lucide-react'
import { adminMenuPanelClass } from '../../adminStyles'

export interface MultiSelectOption<T> {
  value: T
  label: string
  level?: 0 | 1 // 1 = va sangrada (ej: subcategoría)
}

interface AdminMultiSelectProps<T extends string | number> {
  label: string // Texto del botón, ej: "Categorías"
  options: MultiSelectOption<T>[]
  value: T[]
  onChange: (value: T[]) => void
  emptyText?: string
  displayLabel?: string // Texto del botón cuando hay selección (si no, el de la única opción elegida)
  displayCount?: number // Número del contador (si no, cuántas opciones hay marcadas)
}

// Filtro de varias opciones: botón con contador y lista con casillas
function AdminMultiSelect<T extends string | number>({
  label,
  options,
  value,
  onChange,
  emptyText = 'No hay opciones',
  displayLabel,
  displayCount,
}: AdminMultiSelectProps<T>) {
  const count = displayCount ?? value.length
  const single =
    displayLabel ?? (value.length === 1 ? options.find((option) => option.value === value[0])?.label : undefined)

  return (
    <div className="relative shrink-0">
      <Listbox value={value} onChange={onChange} multiple>
        <ListboxButton
          className={`flex h-[38px] max-w-60 items-center gap-1.5 whitespace-nowrap rounded-[9px] border pl-3 text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-admin-accent/10 data-open:border-admin-gray-300 ${
            value.length > 0
              ? 'border-admin-gray-300 bg-admin-surface pr-14 text-admin-ink'
              : 'border-admin-gray-200 bg-admin-surface pr-8 text-admin-gray-700 hover:border-admin-gray-300'
          }`}
        >
          <span className="truncate">{single ?? label}</span>
          {count > 1 && !displayLabel && (
            <span className="rounded-md bg-admin-ink px-1.5 text-[11px] tabular-nums text-admin-on-ink">{count}</span>
          )}
        </ListboxButton>

        <ListboxOptions
          anchor={{ to: 'bottom start', gap: 4 }}
          className={`${adminMenuPanelClass} max-h-80 w-64 overflow-y-auto [--anchor-max-height:20rem]`}
        >
          {options.length === 0 && <p className="px-2.5 py-2 text-sm text-admin-gray-500">{emptyText}</p>}
          {options.map((option) => (
            <ListboxOption
              key={option.value}
              value={option.value}
              className={`group flex cursor-pointer items-center gap-2.5 rounded-lg py-2 pr-2.5 text-sm data-focus:bg-admin-hover ${
                option.level === 1 ? 'pl-7 text-admin-gray-700' : 'pl-2.5 font-medium text-admin-ink'
              }`}
            >
              <span
                aria-hidden="true"
                className="flex size-4 shrink-0 items-center justify-center rounded border border-admin-gray-300 bg-admin-surface text-admin-on-ink group-data-selected:border-admin-ink group-data-selected:bg-admin-ink"
              >
                <Check size={11} strokeWidth={3} className="hidden group-data-selected:block" />
              </span>
              <span className="truncate">{option.label}</span>
            </ListboxOption>
          ))}
        </ListboxOptions>
      </Listbox>

      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange([])}
          aria-label={`Quitar filtro de ${label.toLowerCase()}`}
          title="Quitar filtro"
          className="absolute right-7 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-admin-gray-500 hover:bg-admin-hover hover:text-admin-ink"
        >
          <X size={13} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
      <ChevronDown
        size={14}
        strokeWidth={2}
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-admin-gray-500"
      />
    </div>
  )
}

export default AdminMultiSelect
