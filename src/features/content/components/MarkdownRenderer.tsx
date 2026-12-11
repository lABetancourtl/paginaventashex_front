import Markdown from 'react-markdown'
import type { Components } from 'react-markdown'
import { Link } from 'react-router'

// Estilos de cada elemento: el contenido viene del admin en Markdown.
// react-markdown no interpreta HTML crudo, así que un texto no puede inyectar etiquetas ni scripts
const components: Components = {
  h1: ({ children }) => <h2 className="mt-6 text-base font-bold uppercase tracking-wide text-ink first:mt-0">{children}</h2>,
  h2: ({ children }) => <h2 className="mt-6 text-base font-bold uppercase tracking-wide text-ink first:mt-0">{children}</h2>,
  h3: ({ children }) => <h3 className="mt-5 text-sm font-bold text-ink first:mt-0">{children}</h3>,
  p: ({ children }) => <p className="mt-3 first:mt-0">{children}</p>,
  ul: ({ children }) => <ul className="mt-3 list-disc space-y-1.5 pl-5 first:mt-0">{children}</ul>,
  ol: ({ children }) => <ol className="mt-3 list-decimal space-y-1.5 pl-5 first:mt-0">{children}</ol>,
  strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
  blockquote: ({ children }) => (
    <blockquote className="mt-4 rounded-lg border-l-2 border-header bg-info-soft px-4 py-3 first:mt-0 [&>p]:mt-0">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-6 border-line-soft" />,
  // Enlaces internos con el router; los externos se abren en otra pestaña
  a: ({ href = '', children }) =>
    href.startsWith('/') ? (
      <Link to={href} className="font-semibold text-header underline underline-offset-2">
        {children}
      </Link>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-header underline underline-offset-2">
        {children}
      </a>
    ),
  // Las imágenes no se permiten en estos textos
  img: () => null,
}

export interface MarkdownContentProps {
  children: string
  className?: string
}

function MarkdownRenderer({ children, className = '' }: MarkdownContentProps) {
  return (
    <div className={className}>
      <Markdown components={components}>{children}</Markdown>
    </div>
  )
}

export default MarkdownRenderer
