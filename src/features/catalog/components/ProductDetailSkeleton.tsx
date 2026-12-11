import { Skeleton, SkeletonRegion } from '../../../components/Skeleton'

// Esqueleto del detalle de producto, con la misma distribución que la página real:
// - Celular: foto de borde a borde, fila de miniaturas e información debajo
// - Computador: grilla de fotos 2x2 a la izquierda e información a la derecha
function ProductDetailSkeleton() {
  return (
    <SkeletonRegion
      label="Cargando producto"
      className="block px-4 pt-4 md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(20rem,1fr)] md:gap-8 md:px-10 md:pt-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-10"
    >
      {/* Galería */}
      <div className="-mx-4 md:mx-0">
        <div className="md:grid md:grid-cols-2 md:gap-3">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton
              key={index}
              className={`aspect-[4/5] rounded-none md:rounded-xl ${index > 0 ? 'hidden md:block' : ''}`}
            />
          ))}
        </div>
        {/* Miniaturas (solo celular) */}
        <div className="mt-2 flex gap-2 px-4 py-1 md:hidden">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="aspect-[4/5] w-14 shrink-0" />
          ))}
        </div>
      </div>

      {/* Información */}
      <div className="flex flex-col gap-6 pb-2 pt-6 md:pt-2">
        <div className="space-y-3 border-b border-line-soft pb-6">
          <Skeleton className="h-2.5 w-40" />
          <Skeleton className="h-5 w-4/5" />
          <Skeleton className="h-5 w-32" />
        </div>

        <div className="space-y-3">
          <Skeleton className="h-3 w-16" />
          <div className="flex gap-2">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-11 w-20 rounded-lg" />
            ))}
          </div>
        </div>

        <Skeleton className="h-13 w-full rounded-lg" />

        <div className="space-y-2.5">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-11/12" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      </div>
    </SkeletonRegion>
  )
}

export default ProductDetailSkeleton
