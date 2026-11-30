import { useEffect, useId, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'

const SEARCH_DELAY_MS = 400

interface AdminSearchInputProps {
  value: string
  onChange: (value: string) => void // Se llama cuando el admin deja de escribir
  label: string // Para lectores de pantalla
  placeholder?: string
  className?: string
  autoFocus?: boolean
}

// Buscador con espera: no dispara una búsqueda por cada tecla
function AdminSearchInput({ value, onChange, label, placeholder, className = '', autoFocus }: AdminSearchInputProps) {
  const id = useId()
  const [input, setInput] = useState(value)
  const timerRef = useRef<number | undefined>(undefined)

  // Si el valor cambia desde fuera (ej: "Limpiar filtros"), se refleja aquí
  const [lastValue, setLastValue] = useState(value)
  if (value !== lastValue) {
    setLastValue(value)
    setInput(value)
  }

  const handleInput = (next: string) => {
    setInput(next)
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => onChange(next.trim()), SEARCH_DELAY_MS)
  }

  const clear = () => {
    window.clearTimeout(timerRef.current)
    setInput('')
    onChange('')
  }

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  return (
    <label
      htmlFor={id}
      className={`flex h-[38px] min-w-0 items-center gap-2 rounded-[9px] border border-admin-gray-200 bg-admin-surface px-3 text-sm text-admin-gray-500 transition-colors focus-within:border-admin-accent focus-within:ring-4 focus-within:ring-admin-accent/10 ${className}`}
    >
      <Search size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      <span className="sr-only">{label}</span>
      <input
        id={id}
        type="search"
        value={input}
        onChange={(e) => handleInput(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="min-w-0 flex-1 border-0 bg-transparent text-sm text-admin-ink placeholder:text-admin-gray-500 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {input !== '' && (
        <button
          type="button"
          onClick={clear}
          aria-label="Borrar búsqueda"
          className="-mr-1 flex size-7 shrink-0 items-center justify-center rounded-md hover:bg-admin-hover hover:text-admin-ink"
        >
          <X size={14} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    </label>
  )
}

export default AdminSearchInput
