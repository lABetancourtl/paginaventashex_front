import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import AccordionItem from '../../../components/AccordionItem'
import { Skeleton, SkeletonRegion } from '../../../components/Skeleton'
import MarkdownContent from '../../content/components/MarkdownContent'
import { useContentPage } from '../../content/hooks/useContent'
import { PRODUCT_RETURNS_SLUG, PRODUCT_SHIPPING_SLUG } from '../../content/types'

const TABS = [
  { id: 'about', label: 'Sobre el producto' },
  { id: 'shipping', label: 'Envíos' },
  { id: 'returns', label: 'Devoluciones y garantías' },
] as const

type TabId = (typeof TABS)[number]['id']

interface ProductInfoTabsProps {
  description: string | null
}

// Textos de Envíos y Devoluciones: los edita el admin (Contenido → Páginas y textos)
function StoreText({ slug }: { slug: string }) {
  const page = useContentPage(slug)
  if (page.isPending) {
    return (
      <SkeletonRegion className="block space-y-2">
        <Skeleton className="h-2.5 w-full" />
        <Skeleton className="h-2.5 w-11/12" />
        <Skeleton className="h-2.5 w-2/3" />
      </SkeletonRegion>
    )
  }
  if (page.error) return <p>No pudimos cargar esta información. Intenta de nuevo más tarde.</p>
  return <MarkdownContent>{page.data.body}</MarkdownContent>
}

// Contenido de cada opción: el mismo en las pestañas y en el acordeón
function renderPanel(id: TabId, description: string | null) {
  switch (id) {
    case 'about':
      return description ? (
        <p className="whitespace-pre-line">{description}</p>
      ) : (
        <p>Pronto agregaremos más información sobre este producto.</p>
      )
    case 'shipping':
      return <StoreText slug={PRODUCT_SHIPPING_SLUG} />
    case 'returns':
      return <StoreText slug={PRODUCT_RETURNS_SLUG} />
  }
}

// En el celular: una opción debajo de otra, con + para abrirla y − para cerrarla.
// En pantallas más grandes: pestañas en una fila y, debajo, el contenido de la elegida.
// En ambos empieza abierto "Sobre el producto"
function ProductInfoTabs({ description }: ProductInfoTabsProps) {
  const baseId = useId()
  const [active, setActive] = useState<TabId>('about')
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  // Flechas izquierda/derecha para moverse entre opciones con el teclado
  const handleKeyDown = (e: KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length
    setActive(TABS[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <div>
      {/* Celular: acordeón, cada opción en su propia tarjeta */}
      <div className="space-y-2 sm:hidden">
        {TABS.map((tab) => (
          <AccordionItem key={tab.id} title={tab.label} defaultOpen={tab.id === 'about'} variant="card">
            {renderPanel(tab.id, description)}
          </AccordionItem>
        ))}
      </div>

      {/* Pantallas más grandes: pestañas */}
      <div className="hidden sm:block">
        <div role="tablist" aria-label="Información del producto" className="flex gap-x-5 border-b border-info-line">
          {TABS.map((tab, index) => {
            const selected = tab.id === active
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(tab.id)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                // La elegida en el color del header con una línea debajo; las demás en gris
                className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 text-xs font-bold uppercase tracking-wide transition-colors ${
                  selected ? 'border-header text-header' : 'border-transparent text-ink-muted hover:text-header'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div
          role="tabpanel"
          id={`${baseId}-panel`}
          aria-labelledby={`${baseId}-tab-${active}`}
          className="mt-3.5 text-xs leading-relaxed text-ink/85"
        >
          {renderPanel(active, description)}
        </div>
      </div>
    </div>
  )
}

export default ProductInfoTabs
