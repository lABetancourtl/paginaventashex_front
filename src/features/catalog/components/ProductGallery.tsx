import { cloudinarySrcSet, cloudinaryUrl } from '../../../utils/cloudinary'
import { HIDE_HEADER_ANCHOR } from '../../../hooks/useHideOnScroll'
import { useSnapCarousel } from '../hooks/useSnapCarousel'
import GalleryThumbnails from './GalleryThumbnails'

// Celular: la imagen ocupa todo el ancho · Computador: media columna de la galería
const IMAGE_WIDTHS = [400, 600, 800, 1000, 1200, 1600]
const IMAGE_SIZES = '(min-width: 768px) 35vw, 100vw'

interface ProductGalleryProps {
  images: string[]
  productName: string
}

function ProductGallery({ images, productName }: ProductGalleryProps) {
  const { trackRef, activeIndex, goTo, handlers } = useSnapCarousel<HTMLUListElement>()
  const hasMany = images.length > 1

  if (images.length === 0) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center rounded-xl bg-surface-soft text-sm text-ink-muted">
        Este producto aún no tiene imágenes.
      </div>
    )
  }

  return (
    // Celular: la galería va de borde a borde (anula el padding de la página)
    <div aria-roledescription="carrusel" aria-label={`Imágenes de ${productName}`} className="-mx-4 md:mx-0">
      <div className="relative">
        <ul
          ref={trackRef}
          {...handlers}
          className={[
            // Celular: carrusel horizontal que se acomoda en cada imagen
            'flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
            // Computador: grilla de dos columnas
            'md:grid md:grid-cols-2 md:gap-3 md:overflow-visible',
          ].join(' ')}
        >
          {images.map((url, index) => (
            <li
              key={url}
              {...(index === 0 ? { [HIDE_HEADER_ANCHOR]: '' } : {})}
              aria-roledescription="imagen"
              aria-label={`${index + 1} de ${images.length}`}
              // Computador: cada foto en su tarjeta redondeada · Celular: de borde a borde
              className="aspect-[4/5] w-full shrink-0 snap-start overflow-hidden bg-surface md:w-auto md:rounded-xl"
            >
              <img
                src={cloudinaryUrl(url, 1000)}
                srcSet={cloudinarySrcSet(url, IMAGE_WIDTHS)}
                sizes={IMAGE_SIZES}
                alt={index === 0 ? productName : `${productName}, vista ${index + 1}`}
                // La primera imagen es lo más importante: se pide de inmediato
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'auto'}
                decoding="async"
                className="size-full object-contain"
              />
            </li>
          ))}
        </ul>

        {/* Contador "3 / 8" sobre la foto (solo celular) */}
        {hasMany && (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-ink/75 px-2.5 py-1 text-[0.6875rem] font-semibold tabular-nums tracking-wide text-white backdrop-blur-sm md:hidden"
          >
            {activeIndex + 1} / {images.length}
          </p>
        )}
      </div>

      {/* Miniaturas: solo en celular y si hay más de una imagen */}
      {hasMany && (
        <GalleryThumbnails
          images={images}
          activeIndex={activeIndex}
          onSelect={goTo}
          className="mt-2 md:hidden"
        />
      )}
    </div>
  )
}

export default ProductGallery
