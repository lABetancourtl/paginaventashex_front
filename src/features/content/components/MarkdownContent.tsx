import { Suspense, lazy } from 'react'
import { Skeleton, SkeletonRegion } from '../../../components/Skeleton'
import type { MarkdownContentProps } from './MarkdownRenderer'

// El intérprete de Markdown (react-markdown) pesa: se descarga solo cuando hay un texto que mostrar,
// no con el resto de la tienda
const MarkdownRenderer = lazy(() => import('./MarkdownRenderer'))

function MarkdownFallback() {
  return (
    <SkeletonRegion className="block space-y-2">
      <Skeleton className="h-2.5 w-full" />
      <Skeleton className="h-2.5 w-11/12" />
      <Skeleton className="h-2.5 w-2/3" />
    </SkeletonRegion>
  )
}

function MarkdownContent(props: MarkdownContentProps) {
  return (
    <Suspense fallback={<MarkdownFallback />}>
      <MarkdownRenderer {...props} />
    </Suspense>
  )
}

export default MarkdownContent
