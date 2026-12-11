import { Skeleton, SkeletonRegion } from '../../../components/Skeleton'
import { accountCardClass } from '../accountStyles'

// Esqueletos de "Mi cuenta": el encabezado de la sección y la tarjeta con su contenido

function HeaderSkeleton() {
  return (
    <div className="mb-4 flex h-10 items-center">
      <Skeleton className="h-4 w-32" />
    </div>
  )
}

// Pares "etiqueta: valor" (Perfil)
function DetailRows({ rows }: { rows: number }) {
  return (
    <div className="space-y-5">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="space-y-2">
          <Skeleton className="h-2.5 w-20" />
          <Skeleton className="h-3.5 w-1/2" />
        </div>
      ))}
    </div>
  )
}

// Perfil: encabezado + tarjeta con los datos
export function AccountDetailsSkeleton({ label = 'Cargando tu perfil' }: { label?: string }) {
  return (
    <SkeletonRegion label={label} className="block">
      <HeaderSkeleton />
      <div className={accountCardClass}>
        <DetailRows rows={4} />
      </div>
    </SkeletonRegion>
  )
}

// Direcciones: dos tarjetas (el encabezado de la página ya se ve)
export function AddressListSkeleton() {
  return (
    <SkeletonRegion label="Cargando tus direcciones" className="block">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <div key={index} className={accountCardClass}>
            <Skeleton className="h-3.5 w-2/5" />
            <div className="mt-4 space-y-2.5">
              <Skeleton className="h-3 w-4/5" />
              <Skeleton className="h-3 w-3/5" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonRegion>
  )
}

// Formularios (editar perfil, dirección, contraseña): título + campos + botón
export function AccountFormSkeleton({ fields = 4, label = 'Cargando' }: { fields?: number; label?: string }) {
  return (
    <SkeletonRegion label={label} className="block">
      <HeaderSkeleton />
      <div className="rounded-xl border border-card-line bg-white p-6 md:p-10">
        <div className="space-y-5">
          {Array.from({ length: fields }, (_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-2.5 w-24" />
              <Skeleton className="h-11 w-full rounded-lg" />
            </div>
          ))}
        </div>
        <Skeleton className="mt-8 h-11 w-40 rounded-lg" />
      </div>
    </SkeletonRegion>
  )
}
