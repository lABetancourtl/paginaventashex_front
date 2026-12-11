import { Skeleton, SkeletonRegion } from '../../../components/Skeleton'

// Misma grilla que los listados de productos (categoría, relacionados, inicio)
export const PRODUCT_GRID_CLASS = 'grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 md:gap-x-4'

// Forma de una tarjeta de producto: foto cuadrada, nombre y precio
export function ProductCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-square rounded-xl" />
      <Skeleton className="mt-3 h-3 w-3/4" />
      <Skeleton className="mt-2 h-3 w-1/3" />
    </div>
  )
}

interface ProductGridSkeletonProps {
  count?: number
  // Cuántas se ven en el celular (el resto solo en computador): ej. una fila de 2 en vez de 4
  mobileCount?: number
  label?: string
}

function ProductGridSkeleton({ count = 8, mobileCount = count, label = 'Cargando productos' }: ProductGridSkeletonProps) {
  return (
    <SkeletonRegion label={label} className={PRODUCT_GRID_CLASS}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={index >= mobileCount ? 'hidden md:block' : ''}>
          <ProductCardSkeleton />
        </div>
      ))}
    </SkeletonRegion>
  )
}

export default ProductGridSkeleton
