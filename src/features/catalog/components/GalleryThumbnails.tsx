import { useEffect, useRef } from 'react'
import { cloudinaryUrl } from '../../../utils/cloudinary'

// Ancho pedido a Cloudinary: la miniatura mide ~56px, x3 para pantallas de alta densidad
const THUMB_WIDTH = 168

interface GalleryThumbnailsProps {
  images: string[]
  activeIndex: number
  onSelect: (index: number) => void
  className?: string
}

// Tira horizontal de miniaturas: la activa se resalta y se mantiene a la vista
function GalleryThumbnails({ images, activeIndex, onSelect, className = '' }: GalleryThumbnailsProps) {
  const listRef = useRef<HTMLUListElement>(null)

  // Centra la miniatura activa dentro de la tira (sin mover la página en vertical,
  // por eso no se usa scrollIntoView)
  useEffect(() => {
    const list = listRef.current
    const thumb = list?.children[activeIndex] as HTMLElement | undefined
    if (!list || !thumb) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    list.scrollTo({
      left: thumb.offsetLeft - (list.clientWidth - thumb.clientWidth) / 2,
      behavior: reduceMotion ? 'auto' : 'smooth',
    })
  }, [activeIndex])

  return (
    <ul
      ref={listRef}
      aria-label="Miniaturas"
      className={`relative flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {images.map((url, index) => {
        const active = index === activeIndex
        return (
          <li key={url} className="shrink-0">
            <button
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Ver imagen ${index + 1} de ${images.length}`}
              aria-current={active ? 'true' : undefined}
              className={[
                'block aspect-[4/5] w-14 overflow-hidden rounded-md bg-surface',
                'outline-none transition-[opacity,box-shadow] duration-200',
                'focus-visible:ring-2 focus-visible:ring-ink',
                // La activa con borde oscuro; las demás atenuadas
                active ? 'ring-[1.5px] ring-ink' : 'ring-1 ring-line-soft opacity-70 hover:opacity-100',
              ].join(' ')}
            >
              <img
                src={cloudinaryUrl(url, THUMB_WIDTH)}
                alt=""
                loading="lazy"
                decoding="async"
                className="size-full object-contain"
              />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export default GalleryThumbnails
