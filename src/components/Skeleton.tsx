import type { ReactNode } from 'react'

// ─── Esqueletos de carga ────────────────────────────────────
// Un esqueleto dibuja la forma de lo que viene (fotos, títulos, precios) mientras llegan los datos,
// así la página aparece de inmediato y nada salta de lugar al cargar.
//
// Uso: los bloques <Skeleton> van dentro de un <SkeletonRegion>, que es el que late
// (un solo latido para todo el grupo, sincronizado) y avisa a los lectores de pantalla.

interface SkeletonProps {
  className?: string
}

// Bloque base: el tamaño y la forma los da className (ej: "aspect-square rounded-xl", "h-3 w-1/2")
export function Skeleton({ className = '' }: SkeletonProps) {
  // Tinte del color del header, para que combine con la paleta de la tienda
  return <div className={`rounded-md bg-header/[0.08] ${className}`} />
}

interface SkeletonRegionProps {
  label?: string // Lo que oye un lector de pantalla
  className?: string
  children: ReactNode
}

export function SkeletonRegion({ label = 'Cargando', className = '', children }: SkeletonRegionProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={`animate-pulse motion-reduce:animate-none ${className}`}
    >
      <div aria-hidden="true" className="contents">
        {children}
      </div>
    </div>
  )
}
