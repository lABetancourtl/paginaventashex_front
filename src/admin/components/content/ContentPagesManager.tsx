import { ArrowDown, ArrowUp, EyeOff, Lock, Plus } from 'lucide-react'
import { m } from 'motion/react'
import ContentPageEditor from './ContentPageEditor'
import { adminIconButtonClass, adminPanelClass, adminSmallButtonClass } from '../../adminStyles'
import { useMoveContentPage } from '../../../features/content/hooks/useContent'
import { CONTENT_GROUP_LABELS } from '../../../features/content/types'
import type { ContentGroup, ContentPage } from '../../../features/content/types'

const GROUP_ORDER: ContentGroup[] = ['About', 'Help', 'Legal', 'Product']

interface ContentPagesManagerProps {
  pages: ContentPage[]
  selected: number | 'new' | null
  onSelect: (selection: number | 'new' | null) => void
}

// Lista de textos por grupo (izquierda) y editor del elegido (derecha)
function ContentPagesManager({ pages, selected, onSelect }: ContentPagesManagerProps) {
  const move = useMoveContentPage()
  const current = typeof selected === 'number' ? pages.find((page) => page.id === selected) ?? null : null

  return (
    <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
      <nav aria-label="Páginas y textos" className={`${adminPanelClass} p-3 lg:sticky lg:top-24`}>
        <button
          type="button"
          onClick={() => onSelect('new')}
          className={`${adminSmallButtonClass} mb-3 w-full`}
          aria-pressed={selected === 'new'}
        >
          <Plus size={14} aria-hidden="true" /> Nueva página
        </button>

        {GROUP_ORDER.map((group) => {
          const items = pages.filter((page) => page.group === group).sort((a, b) => a.sortOrder - b.sortOrder)
          if (items.length === 0) return null
          return (
            <section key={group} className="mt-3 first-of-type:mt-0">
              <h3 className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-admin-muted">
                {CONTENT_GROUP_LABELS[group]}
              </h3>
              <ul className="space-y-0.5">
                {items.map((page, index) => {
                  const active = page.id === selected
                  return (
                    <li key={page.id} className="group relative flex items-center">
                      {/* Fondo de la página elegida: se desliza al cambiar */}
                      {active && (
                        <m.span
                          layoutId="content-page-active"
                          aria-hidden="true"
                          className="absolute inset-0 rounded-lg bg-admin-active"
                          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => onSelect(page.id)}
                        aria-current={active ? 'true' : undefined}
                        className={`relative flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left text-sm ${
                          active ? 'font-semibold text-admin-ink' : 'text-admin-gray-700 hover:bg-admin-hover'
                        }`}
                      >
                        <span className="truncate">{page.title}</span>
                        {page.isSystem && <Lock size={12} className="shrink-0 text-admin-muted" aria-label="Texto de sistema" />}
                        {!page.isPublished && <EyeOff size={13} className="shrink-0 text-admin-muted" aria-label="Oculta" />}
                      </button>
                      {/* Ordenar dentro del grupo (el orden del footer) */}
                      {group !== 'Product' && (
                        <span className="relative flex opacity-100 lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
                          <button
                            type="button"
                            disabled={index === 0 || move.isPending}
                            onClick={() => move.mutate({ id: page.id, direction: 'up' })}
                            aria-label={`Subir ${page.title}`}
                            className={`${adminIconButtonClass} size-7`}
                          >
                            <ArrowUp size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={index === items.length - 1 || move.isPending}
                            onClick={() => move.mutate({ id: page.id, direction: 'down' })}
                            aria-label={`Bajar ${page.title}`}
                            className={`${adminIconButtonClass} size-7`}
                          >
                            <ArrowDown size={14} aria-hidden="true" />
                          </button>
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </nav>

      {selected === null ? (
        <div className={`${adminPanelClass} flex min-h-64 items-center justify-center p-8 text-center text-sm text-admin-muted`}>
          Elige una página para editarla o crea una nueva.
        </div>
      ) : typeof selected === 'number' && !current ? (
        // Recién creada: espera a que la lista se actualice
        <div className={`${adminPanelClass} min-h-64 animate-pulse`} aria-busy="true" />
      ) : (
        // key: al cambiar de página el formulario empieza con los datos de la nueva
        <ContentPageEditor
          key={selected === 'new' ? 'new' : `${selected}-${current?.updatedAtUtc}`}
          page={current}
          onSaved={(id) => onSelect(id)}
          onDeleted={() => onSelect(null)}
        />
      )}
    </div>
  )
}

export default ContentPagesManager
