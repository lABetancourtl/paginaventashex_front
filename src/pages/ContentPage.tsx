import { useParams } from 'react-router'
import { ApiRequestError } from '../api/client'
import Seo from '../components/Seo'
import { Skeleton, SkeletonRegion } from '../components/Skeleton'
import MarkdownContent from '../features/content/components/MarkdownContent'
import { useContentPage } from '../features/content/hooks/useContent'
import { contentPagePath } from '../features/content/types'
import NotFoundPage from './NotFoundPage'

// Descripción para buscadores: el inicio del texto, sin marcas de Markdown
function toDescription(markdown: string): string {
  const plain = markdown
    .replace(/[#>*_`~-]+/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
  return plain.length > 155 ? `${plain.slice(0, 152).trimEnd()}...` : plain
}

// Páginas de texto enlazadas desde el footer (Sobre nosotros, políticas...). Las edita el admin
function ContentPage() {
  const { slug = '' } = useParams()
  const page = useContentPage(slug)

  if (page.isPending) {
    return (
      <SkeletonRegion label="Cargando página" className="mx-auto block max-w-2xl space-y-3 pb-12">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="mt-6 h-3 w-full" />
        <Skeleton className="h-3 w-11/12" />
        <Skeleton className="h-3 w-4/5" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-3/5" />
      </SkeletonRegion>
    )
  }

  // Una página que no existe, o que el admin ocultó
  if (page.error) {
    if (page.error instanceof ApiRequestError && page.error.status === 404) return <NotFoundPage />
    return <p className="py-10 text-center text-danger">{page.error.message}</p>
  }

  const { title, body } = page.data

  return (
    <article className="mx-auto max-w-2xl pb-12">
      <Seo title={title} description={toDescription(body) || undefined} path={contentPagePath(page.data.slug)} />
      <h1 className="text-xl font-extrabold uppercase tracking-wide md:text-2xl">{title}</h1>
      <MarkdownContent className="mt-6 text-sm leading-relaxed text-ink/85">
        {body || 'Pronto publicaremos esta información.'}
      </MarkdownContent>
    </article>
  )
}

export default ContentPage
