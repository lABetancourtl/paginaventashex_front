import type { ReactNode } from 'react'
import { Minus, Plus } from 'lucide-react'

interface AccordionItemProps {
  title: string
  defaultOpen?: boolean
  // line: separada por una línea debajo. card: tarjeta verde azulado claro propia, más pequeña
  // (para ir junto a textos chicos, ej: el detalle del producto)
  variant?: 'line' | 'card'
  children: ReactNode
}

function AccordionItem({ title, defaultOpen = false, variant = 'line', children }: AccordionItemProps) {
  const card = variant === 'card'
  const iconSize = card ? 16 : 18
  // En la tarjeta, trazo grueso: el + / − resalta junto a los títulos en negrilla
  const iconStroke = card ? 2.5 : 1.5
  return (
    <details open={defaultOpen} className={`group ${card ? 'rounded-xl bg-info-soft px-4' : 'border-b border-line'}`}>
      <summary
        className={`flex cursor-pointer list-none items-center justify-between gap-3 font-bold uppercase tracking-wide [&::-webkit-details-marker]:hidden ${
          card ? 'py-3.5 text-xs text-header' : 'py-4 text-sm'
        }`}
      >
        {title}
        {/* El ícono cambia según el estado de <details> */}
        <Plus size={iconSize} strokeWidth={iconStroke} aria-hidden="true" className="shrink-0 group-open:hidden" />
        <Minus size={iconSize} strokeWidth={iconStroke} aria-hidden="true" className="hidden shrink-0 group-open:block" />
      </summary>

      <div className={card ? 'pb-4 text-xs leading-relaxed text-ink/85' : 'pb-5 text-sm leading-relaxed text-ink-muted'}>
        {children}
      </div>
    </details>
  )
}

export default AccordionItem
