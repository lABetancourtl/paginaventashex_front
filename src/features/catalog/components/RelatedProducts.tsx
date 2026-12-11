import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { useProductSearch } from '../hooks/useProductSearch'
import { categoryPath } from '../catalogNav'
import ProductCard from './ProductCard'
import ProductGridSkeleton, { PRODUCT_GRID_CLASS } from './ProductGridSkeleton'
import RevealItem from '../../../components/motion/RevealItem'

const MAX_PRODUCTS = 4

interface RelatedProductsProps {
  subcategorySlug: string // La subcategoría del producto (por ejemplo, Niños › Camisetas)
  categorySlug: string // Su categoría principal (Niños); puede ser la misma si no tiene subcategoría
  excludeId: number // El producto que se está viendo
}

// "Esto te puede gustar": primero otros productos de la misma subcategoría y,
// si no alcanzan para llenar la fila, se completa con otros de la categoría principal.
// Usa la misma búsqueda que la página de la categoría (comparten caché)
function RelatedProducts({ subcategorySlug, categorySlug, excludeId }: RelatedProductsProps) {
  const sameSub = useProductSearch({ categorySlug: subcategorySlug, page: 1 })

  const fromSub = (sameSub.data?.items ?? []).filter((product) => product.id !== excludeId)

  // La categoría principal solo se pide si hace falta completar
  const needsFill = sameSub.isSuccess && fromSub.length < MAX_PRODUCTS && subcategorySlug !== categorySlug
  const sameRoot = useProductSearch({ categorySlug, page: 1 }, needsFill)

  // Sin repetir: los de la subcategoría primero, luego los de la principal que no estén ya
  const seen = new Set([excludeId, ...fromSub.map((product) => product.id)])
  const fill = needsFill ? (sameRoot.data?.items ?? []).filter((product) => !seen.has(product.id)) : []
  const products = [...fromSub, ...fill].slice(0, MAX_PRODUCTS)

  const isPending = sameSub.isPending || (needsFill && sameRoot.isPending)

  // Sin resultados (o si falló la búsqueda), la sección no aparece
  if (sameSub.error || (!isPending && products.length === 0)) return null

  return (
    <section aria-labelledby="related-title" className="px-4 py-12 md:px-10 md:pt-18 md:pb-14">
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 id="related-title" className="text-sm font-extrabold uppercase tracking-wider md:text-base">
          Esto te puede gustar
        </h2>
        <Link
          to={categoryPath(categorySlug)}
          className="group inline-flex shrink-0 items-center gap-1.5 text-xs font-bold uppercase tracking-wide underline-offset-4 hover:underline"
        >
          Ver todo
          <ArrowRight
            size={14}
            strokeWidth={2}
            aria-hidden="true"
            className="transition-transform motion-safe:group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      {isPending ? (
        <ProductGridSkeleton count={MAX_PRODUCTS} />
      ) : (
        <ul className={PRODUCT_GRID_CLASS}>
          {products.map((product, index) => (
            <RevealItem key={product.id} index={index}>
              <ProductCard product={product} />
            </RevealItem>
          ))}
        </ul>
      )}
    </section>
  )
}

export default RelatedProducts
