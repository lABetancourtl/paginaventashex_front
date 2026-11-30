import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react'
import { Check, ChevronDown } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { adminMenuPanelClass } from '../../adminStyles'

export interface SelectOption<T> {
  value: T
  label: string
}

interface AdminSelectProps<T extends string> {
  label: string // Nombre del filtro para lectores de pantalla (ej: "Ordenar por")
  prefix?: string // Texto antes del valor en el botón (ej: "Orden:")
  icon?: LucideIcon
  options: SelectOption<T>[]
  value: T
  onChange: (value: T) => void
  highlighted?: boolean // Marca el botón cuando el filtro no está en su valor por defecto
}

// Filtro de una sola opción, con el mismo aspecto que AdminMultiSelect
function AdminSelect<T extends string>({ label, prefix, icon: Icon, options, value, onChange, highlighted = false }: AdminSelectProps<T>) {
  const current = options.find((option) => option.value === value)

  return (
    <Listbox value={value} onChange={onChange}>
      <ListboxButton
        aria-label={`${label}: ${current?.label ?? ''}`}
        className={`flex h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[9px] border pl-3 pr-2.5 text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-admin-accent/10 data-open:border-admin-gray-300 ${
          highlighted
            ? 'border-admin-gray-300 bg-admin-surface text-admin-ink'
            : 'border-admin-gray-200 bg-admin-surface text-admin-gray-700 hover:border-admin-gray-300'
        }`}
      >
        {Icon && <Icon size={14} strokeWidth={1.75} aria-hidden="true" className="text-admin-gray-500" />}
        {prefix && <span className="text-admin-gray-500">{prefix}</span>}
        <span>{current?.label}</span>
        <ChevronDown size={14} strokeWidth={2} aria-hidden="true" className="text-admin-gray-500" />
      </ListboxButton>

      <ListboxOptions anchor={{ to: 'bottom start', gap: 4 }} className={`${adminMenuPanelClass} w-56`}>
        {options.map((option) => (
          <ListboxOption
            key={option.value}
            value={option.value}
            className="group flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-admin-ink data-focus:bg-admin-hover"
          >
            <span className="flex-1 truncate">{option.label}</span>
            <Check size={14} strokeWidth={2.25} aria-hidden="true" className="invisible text-admin-accent group-data-selected:visible" />
          </ListboxOption>
        ))}
      </ListboxOptions>
    </Listbox>
  )
}

export default AdminSelect
