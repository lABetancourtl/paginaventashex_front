import { useRef, useState } from 'react'
import { Bold, Eye, Heading2, Link2, List, ListOrdered, Pencil, Quote } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import MarkdownContent from '../../../features/content/components/MarkdownContent'
import { adminInputClass } from '../../adminStyles'

interface FormatAction {
  label: string
  icon: LucideIcon
  // Envuelve la selección (before + texto + after) o antepone un prefijo a cada línea seleccionada
  wrap?: [string, string]
  linePrefix?: string | ((index: number) => string)
  placeholder: string
}

const ACTIONS: FormatAction[] = [
  { label: 'Título', icon: Heading2, linePrefix: '## ', placeholder: 'Título' },
  { label: 'Negrita', icon: Bold, wrap: ['**', '**'], placeholder: 'texto en negrita' },
  { label: 'Lista', icon: List, linePrefix: '- ', placeholder: 'Elemento' },
  { label: 'Lista numerada', icon: ListOrdered, linePrefix: (i) => `${i + 1}. `, placeholder: 'Paso' },
  { label: 'Nota destacada', icon: Quote, linePrefix: '> ', placeholder: 'Nota importante' },
  { label: 'Enlace', icon: Link2, wrap: ['[', '](https://)'], placeholder: 'texto del enlace' },
]

interface MarkdownEditorProps {
  id: string
  value: string
  onChange: (value: string) => void
  describedBy?: string
}

// Editor de Markdown: barra de formato + texto, y al lado (o en pestaña en pantallas chicas)
// la vista previa con los mismos estilos de la tienda
function MarkdownEditor({ id, value, onChange, describedBy }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [mobileView, setMobileView] = useState<'write' | 'preview'>('write')

  const apply = (action: FormatAction) => {
    const textarea = textareaRef.current
    if (!textarea) return
    const { selectionStart: start, selectionEnd: end } = textarea
    const selected = value.slice(start, end) || action.placeholder

    let insert: string
    // Parte que queda seleccionada al terminar: solo el texto (sin ## ni **), para escribir encima
    let innerOffset = 0
    if (action.wrap) {
      insert = `${action.wrap[0]}${selected}${action.wrap[1]}`
      innerOffset = action.wrap[0].length
    } else {
      const prefix = action.linePrefix!
      const prefixFor = (index: number) => (typeof prefix === 'function' ? prefix(index) : prefix)
      insert = selected
        .split('\n')
        .map((line, index) => `${prefixFor(index)}${line}`)
        .join('\n')
      innerOffset = prefixFor(0).length
      // Los bloques (títulos, listas, notas) empiezan en su propia línea
      if (start > 0 && value[start - 1] !== '\n') {
        insert = `\n${insert}`
        innerOffset += 1
      }
    }

    onChange(value.slice(0, start) + insert + value.slice(end))
    const singleLine = !selected.includes('\n')
    requestAnimationFrame(() => {
      textarea.focus()
      if (singleLine) textarea.setSelectionRange(start + innerOffset, start + innerOffset + selected.length)
      else textarea.setSelectionRange(start, start + insert.length)
    })
  }

  const tabClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
      active ? 'bg-admin-hover text-admin-ink' : 'text-admin-muted hover:text-admin-text'
    }`

  return (
    <div className="overflow-hidden rounded-lg border border-admin-line">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-admin-line bg-admin-bg px-2 py-1.5">
        <div role="toolbar" aria-label="Formato" className="flex flex-wrap gap-0.5">
          {ACTIONS.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={() => apply(action)}
              title={action.label}
              aria-label={action.label}
              className="inline-flex size-8 items-center justify-center rounded-md text-admin-gray-700 hover:bg-admin-hover hover:text-admin-ink"
            >
              <action.icon size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          ))}
        </div>
        {/* En pantallas chicas: escribir o ver la vista previa */}
        <div className="flex gap-1 lg:hidden">
          <button type="button" onClick={() => setMobileView('write')} className={tabClass(mobileView === 'write')}>
            <Pencil size={13} aria-hidden="true" /> Escribir
          </button>
          <button type="button" onClick={() => setMobileView('preview')} className={tabClass(mobileView === 'preview')}>
            <Eye size={13} aria-hidden="true" /> Vista previa
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2">
        <textarea
          ref={textareaRef}
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={describedBy}
          rows={16}
          spellCheck
          className={`${adminInputClass} min-h-80 resize-y rounded-none border-0 font-mono text-[13px] leading-relaxed focus:ring-0 ${
            mobileView === 'preview' ? 'hidden lg:block' : ''
          }`}
        />
        <div
          aria-label="Vista previa"
          className={`min-h-80 border-admin-line bg-white px-5 py-4 lg:border-l ${
            mobileView === 'write' ? 'hidden lg:block' : ''
          }`}
        >
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-admin-muted">
            Vista previa en la tienda
          </p>
          {value.trim() ? (
            <MarkdownContent className="text-sm leading-relaxed text-ink/85">{value}</MarkdownContent>
          ) : (
            <p className="text-sm text-admin-muted">Escribe a la izquierda para ver cómo se verá.</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default MarkdownEditor
