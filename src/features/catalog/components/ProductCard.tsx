import { useEffect, useRef, useState } from 'react'
import type { PointerEvent, UIEvent } from 'react'
import { Link } from 'react-router'
import { ChevronLeft, ChevronRight, ImageOff, Plus } from 'lucide-react'
import { cloudinarySrcSet, cloudinaryUrl } from '../../../utils/cloudinary'
import { toSingular } from '../../../utils/text'
import ProductPrice from './ProductPrice'
import QuickAdd, { SUCCESS_MS } from './QuickAdd'
import QuickAddSheet from './QuickAddSheet'
import { useCarouselLoop } from '../hooks/useCarouselLoop'
import type { Product } from '../types'

const IMAGE_WIDTHS = [300, 450, 600, 900, 1200]
const IMAGE_SIZES = '(min-width: 768px) 25vw, 50vw'

// Con mouse, la foto de hover se descarga de una vez (se ve apenas el mouse entra). En celular no
const HAS_MOUSE = window.matchMedia('(pointer: fine)').matches

interface ProductImageProps {
  url: string
  alt: string
  eager?: boolean // Descargar ya, aunque esté fuera de la vista (ej: las demás fotos del carrusel)
}

function ProductImage({ url, alt, eager = false }: ProductImageProps) {
  return (
    <img
      src={cloudinaryUrl(url, 600)}
      srcSet={cloudinarySrcSet(url, IMAGE_WIDTHS)}
      sizes={IMAGE_SIZES}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className="size-full object-contain"
    />
  )
}

// Lo mínimo para pintar la tarjeta: sirve para el catálogo y para los estantes del inicio
export type ProductCardData = Pick<
  Product,
  | 'id'
  | 'name'
  | 'price'
  | 'finalPrice'
  | 'discountPercent'
  | 'catalogMainUrl'
  | 'catalogHoverUrl'
  | 'catalogImageUrls'
  | 'inStock'
> & { categoryName?: string }

interface ProductCardProps {
  product: ProductCardData
}

function ProductCard({ product }: ProductCardProps) {
  const { catalogMainUrl: mainUrl, catalogHoverUrl: hoverUrl } = product
  // Fotos que se pasan en celular: todas, si llegan; si no, la principal y la del hover.
  // La primera siempre es la principal (la que se ve en computador)
  const extraUrls = (product.catalogImageUrls ?? []).filter((url) => url !== mainUrl && url !== hoverUrl)
  const photos = mainUrl ? [mainUrl, ...(hoverUrl ? [hoverUrl] : []), ...extraUrls] : []
  const isCarousel = photos.length > 1
  const thumbRef = useRef<HTMLSpanElement>(null)
  // Celular: en la última foto, seguir deslizando vuelve a la primera
  const {
    trackRef: photosTrackRef,
    fadeRef: photoFadeRef,
    crossfadeTo,
    next: nextPhoto,
    prev: prevPhoto,
    handlers: loopHandlers,
  } = useCarouselLoop(thumbRef)
  // La foto de hover va segunda en el carrusel
  const hoverIndex = isCarousel && hoverUrl ? 1 : null

  // Mouse: al entrar se muestra la foto de hover (con fundido) y desde ahí se sigue con las
  // flechas si se quiere; al salir, vuelve a la principal
  const handlePointerEnter = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    setWantsQuickAdd(true)
    if (hoverIndex !== null) crossfadeTo(hoverIndex)
  }
  const handlePointerLeave = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    setQuickAddReset((count) => count + 1)
    if (isCarousel) crossfadeTo(0)
  }
  const productHref = `/producto/${product.id}`
  const soldOut = product.inStock === false

  // Agregar rápido. Con mouse: al pasar encima salen las tallas sobre la foto (el detalle se
  // pide la primera vez que se pasa). Pantallas táctiles: el "+" abre una hoja desde abajo
  const [wantsQuickAdd, setWantsQuickAdd] = useState(false)
  // Al salir el mouse, la barra vuelve al botón "Agregar"
  const [quickAddReset, setQuickAddReset] = useState(0)
  const [sheetOpen, setSheetOpen] = useState(false)
  // La miniatura de la hoja usa el mismo archivo que ya muestra la tarjeta (currentSrc de la foto
  // principal): está en la caché del navegador y aparece al instante, sin otra descarga
  const articleRef = useRef<HTMLElement>(null)
  const [sheetImageSrc, setSheetImageSrc] = useState<string | undefined>()

  const openSheet = () => {
    setSheetImageSrc(articleRef.current?.querySelector('img')?.currentSrc || undefined)
    setSheetOpen(true)
  }
  // Tras agregar, la barra queda a la vista mientras dura el aviso aunque el mouse se vaya
  const [justAdded, setJustAdded] = useState(false)
  useEffect(() => {
    if (!justAdded) return
    const timer = setTimeout(() => setJustAdded(false), SUCCESS_MS)
    return () => clearTimeout(timer)
  }, [justAdded])

  // Celular: la barra sigue al deslizar entre las fotos (sin re-render, directo al estilo)
  const handlePhotosScroll = (e: UIEvent<HTMLDivElement>) => {
    const track = e.currentTarget
    const max = track.scrollWidth - track.clientWidth
    const progress = max > 0 ? track.scrollLeft / max : 0
    // La barra mide 1/n del ancho: para llegar al final se mueve n - 1 veces su propio ancho
    if (thumbRef.current) thumbRef.current.style.transform = `translateX(${progress * (photos.length - 1) * 100}%)`
  }

  return (
    <article
      ref={articleRef}
      className="group"
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onFocus={() => setWantsQuickAdd(true)}
    >
      <div className="relative">
        {/* La foto repite el enlace del nombre: fuera del orden del teclado */}
        <Link to={productHref} tabIndex={-1} aria-hidden="true" className="block">
          {/* Cuadrado, como las fotos: sin espacio sobrante arriba ni abajo */}
          <div className="relative aspect-square overflow-hidden rounded-xl">
            {isCarousel ? (
              // Todas las fotos en fila. Celular: se deslizan con el dedo. Computador: con las flechas.
              // Las demás fotos cargan en diferido; con mouse se piden al pasar por la tarjeta
              <div
                ref={photosTrackRef}
                onScroll={handlePhotosScroll}
                {...loopHandlers}
                className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {photos.map((url, index) => (
                  <div key={url} className="size-full shrink-0 snap-start">
                    {/* Con mouse, la de hover se descarga de una vez; las demás, al pasar por la tarjeta */}
                    <ProductImage
                      url={url}
                      alt={index === 0 ? product.name : ''}
                      eager={(HAS_MOUSE && index === hoverIndex) || (index > 0 && wantsQuickAdd)}
                    />
                  </div>
                ))}
              </div>
            ) : mainUrl ? (
              <ProductImage url={mainUrl} alt={product.name} />
            ) : (
              <div className="flex size-full items-center justify-center text-ink-muted/50">
                <ImageOff size={32} strokeWidth={1.25} aria-hidden="true" />
                <span className="sr-only">Producto sin imagen</span>
              </div>
            )}

            {/* Computador: copia de la foto anterior para el fundido al cambiar a la de hover y volver */}
            {isCarousel && (
              <img
                ref={photoFadeRef}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 size-full object-contain opacity-0"
              />
            )}

            {soldOut && (
              <span className="absolute left-2 top-2 bg-ink/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                Agotado
              </span>
            )}
          </div>
        </Link>

        {/* Mouse: barra translúcida con las tallas sobre la parte de abajo de la foto al pasar encima (o con el foco del teclado) */}
        {/* Computador: flechas para pasar las fotos, al pasar el mouse. En bucle: desde la última,
            "siguiente" vuelve a la primera y desde la primera, "anterior" va a la última */}
        {isCarousel &&
          (
            [
              { label: 'Foto anterior', onClick: prevPhoto, Icon: ChevronLeft, side: 'left-1' },
              { label: 'Foto siguiente', onClick: nextPhoto, Icon: ChevronRight, side: 'right-1' },
            ] as const
          ).map(({ label, onClick, Icon, side }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              aria-label={label}
              className={`absolute ${side} top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center text-ink opacity-0 transition-opacity duration-200 hover:text-ink/70 group-focus-within:opacity-100 group-hover:opacity-100 pointer-fine:flex`}
            >
              <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
            </button>
          ))}

        {/* Aquí solo se mueve: la opacidad va en la propia barra (QuickAdd), porque un padre con
            opacidad < 1 le quita el desenfoque del fondo y la foto se difumina de golpe al final */}
        {!soldOut && (
          <div
            data-shown={justAdded}
            className={`group/quick-add absolute inset-x-6 bottom-2.5 hidden transition-transform duration-[180ms] ease-out pointer-fine:block motion-reduce:transition-none ${
              justAdded
                ? 'translate-y-0'
                : 'pointer-events-none translate-y-1.5 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-hover:pointer-events-auto group-hover:translate-y-0'
            }`}
          >
            {wantsQuickAdd && (
              <QuickAdd productId={product.id} onAdded={() => setJustAdded(true)} resetKey={quickAddReset} />
            )}
          </div>
        )}
      </div>

      {/* Celular: barra que avisa que hay más fotos al deslizar (la parte oscura es la foto que se ve).
          Con una sola foto no se ve, pero guarda su espacio para que los nombres queden alineados */}
      <div
        aria-hidden="true"
        className={`mt-2 h-[3px] overflow-hidden rounded-full bg-ink/10 md:hidden ${isCarousel ? '' : 'invisible'}`}
      >
        {isCarousel && (
          <span
            ref={thumbRef}
            className="block h-full rounded-full bg-ink/35 will-change-transform"
            style={{ width: `${100 / photos.length}%` }}
          />
        )}
      </div>

      {/* Se ve la subcategoría en singular; el nombre completo queda para lectores de pantalla.
          Sin subcategoría (estantes del inicio), se muestra el nombre */}
      {/* relative: en táctil, el área del "+" se estira sobre toda la fila */}
      <div className="relative mt-3 flex items-start gap-1">
        <Link to={productHref} className="block min-w-0 flex-1">
          <h3 className="px-1 text-xs font-bold uppercase tracking-wide">
            {product.categoryName ? (
              <>
                {toSingular(product.categoryName)}
                <span className="sr-only">: {product.name}</span>
              </>
            ) : (
              product.name
            )}
          </h3>

          <div className="mt-1 px-1">
            <ProductPrice
              price={product.price}
              finalPrice={product.finalPrice}
              discountPercent={product.discountPercent}
            />
          </div>
        </Link>

        {/* Táctil: "+" junto al nombre. Su ::after cubre toda la fila (nombre, precio y "+"),
            así que tocar cualquier parte abre la hoja de variantes en vez de ir al detalle */}
        {!soldOut && (
          <button
            type="button"
            onClick={openSheet}
            aria-label={`Agregar ${product.name} a la bolsa`}
            className="-mr-1.5 -mt-1.5 hidden size-9 shrink-0 items-center justify-center text-ink after:absolute after:inset-0 after:content-[''] pointer-coarse:flex"
          >
            <Plus size={18} strokeWidth={1.25} aria-hidden="true" />
          </button>
        )}
      </div>

      <QuickAddSheet
        product={product}
        imageSrc={sheetImageSrc}
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
      />
    </article>
  )
}

export default ProductCard