import { useEffect, useRef, useState } from 'react'
import type { TouchEvent } from 'react'
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react'
import { ImageOff, X } from 'lucide-react'
import { useAddToCart } from '../../cart/hooks/useCart'
import { useProduct } from '../hooks/useProduct'
import { findVariant, getColorOptions, getSizeOptions, isAvailable } from '../variants'
import type { ProductDetail } from '../types'
import { cloudinaryUrl } from '../../../utils/cloudinary'
import AddedOverlay from './AddedOverlay'
import type { AddedPhase } from './AddedOverlay'
import ProductPrice from './ProductPrice'
import type { ProductCardData } from './ProductCard'
import { m } from 'motion/react'
import { TAP_PRESS, TAP_TRANSITION } from '../../../components/motion/tap'

// Arrastrar la hoja hacia abajo más de esto la cierra
const SWIPE_CLOSE_PX = 80
// Tras agregar, la animación de "Agregado" se ve este tiempo y la hoja se cierra
const CLOSE_AFTER_ADD_MS = 1300

const labelClass = 'text-[11px] font-bold tracking-[0.07em]'
const labelValueClass = 'font-medium tracking-normal text-ink-muted'

// Opciones de 44px (área táctil cómoda), con el redondeo del botón "Agregar a la bolsa" del detalle (8px). La elegida: borde y texto del color del header sobre su tono suave (1,5px con la sombra, sin mover nada)
const sizeClass = [
  'h-11 rounded-lg border border-[#d6d6d6] bg-white px-[18px] text-xs font-medium text-ink',
  'transition-[background-color,border-color,box-shadow] duration-200',
  'aria-pressed:border-header aria-pressed:bg-info-soft aria-pressed:font-bold aria-pressed:text-header aria-pressed:shadow-[inset_0_0_0_0.5px_var(--color-header)]',
  'disabled:border-[#eee] disabled:text-[#bbb] disabled:line-through',
].join(' ')

// ─── Tallas, colores y el botón que dice qué falta ──────────
interface SheetPickerProps {
  product: ProductDetail
  onLockChange: (locked: boolean) => void
  onAdded: () => void
}

function SheetPicker({ product, onLockChange, onAdded }: SheetPickerProps) {
  const { variants } = product
  const sizes = getSizeOptions(variants)
  const colors = getColorOptions(variants)
  const hasSizes = sizes.length > 0
  const hasManyColors = colors.length > 1
  const addToCart = useAddToCart()

  // Solo los pasos que el producto tiene: nada, talla, o talla y luego color
  const [sizeId, setSizeId] = useState<number | null>(null)
  const [colorId, setColorId] = useState<number | null>(null)
  const [phase, setPhase] = useState<AddedPhase>(null)
  const [addedLabel, setAddedLabel] = useState('')

  const size = sizes.find((option) => option.id === sizeId)
  const color = colors.find((option) => option.id === colorId)
  const needSize = hasSizes && sizeId === null
  const needColor = hasManyColors && colorId === null
  const ready = !needSize && !needColor
  const busy = addToCart.isPending || phase !== null

  // Los colores se despliegan después de la talla (o de una vez, si no hay tallas)
  const showColors = hasManyColors && (!hasSizes || sizeId !== null)
  const visibleColors = hasSizes
    ? colors.filter((option) => variants.some((v) => v.sizeId === sizeId && v.colorId === option.id))
    : colors

  // Mientras se ve "Agregado" la hoja no se cierra; al terminar, se cierra sola.
  // Las funciones van en una referencia: cambian en cada render y reiniciarían el temporizador
  const callbacksRef = useRef({ onLockChange, onAdded })
  callbacksRef.current = { onLockChange, onAdded }
  useEffect(() => {
    if (phase !== 'in') return
    callbacksRef.current.onLockChange(true)
    const timer = setTimeout(() => {
      callbacksRef.current.onLockChange(false)
      callbacksRef.current.onAdded()
    }, CLOSE_AFTER_ADD_MS)
    return () => clearTimeout(timer)
  }, [phase])

  const chooseSize = (id: number) => {
    addToCart.reset()
    setSizeId(id)
    setColorId(null)
  }

  const add = () => {
    if (!ready || busy) return
    const variant = findVariant(variants, sizeId, hasManyColors ? colorId : (colors[0]?.id ?? null))
    if (!variant || variant.stock <= 0) return
    addToCart.mutate(
      { variantId: variant.id, quantity: 1 },
      {
        onSuccess: () => {
          setAddedLabel([variant.sizeName, hasManyColors ? variant.colorName : null].filter(Boolean).join(' · '))
          setPhase('in')
        },
      },
    )
  }

  const buttonLabel = addToCart.isPending
    ? 'AGREGANDO...'
    : needSize
      ? 'ELIGE UNA TALLA'
      : needColor
        ? 'ELIGE UN COLOR'
        : 'AGREGAR A LA BOLSA'

  return (
    <div className="flex flex-col gap-[18px]">
      {hasSizes && (
        <div className="flex flex-col gap-2.5">
          <p className={labelClass}>
            TALLA{size && <span className={labelValueClass}> · {size.name}</span>}
          </p>
          <div role="group" aria-label="Talla" className="flex flex-wrap gap-2">
            {sizes.map((option) => {
              const available = isAvailable(variants, { sizeId: option.id })
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => !busy && chooseSize(option.id)}
                  disabled={!available}
                  aria-pressed={sizeId === option.id}
                  aria-label={available ? `Talla ${option.name}` : `Talla ${option.name} (agotada)`}
                  className={sizeClass}
                >
                  {option.name}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Se despliega: de 0 a su alto (grid-rows) y el margen negativo se come el espacio entre bloques */}
      {hasManyColors && (
        <div
          inert={!showColors}
          className={`grid transition-[grid-template-rows,opacity,margin-top] duration-[350ms] ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none ${
            showColors ? 'grid-rows-[1fr] opacity-100' : '-mt-[18px] grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="flex min-h-0 flex-col gap-2.5 overflow-hidden">
            <p className={labelClass}>
              COLOR{color && <span className={labelValueClass}> · {color.name}</span>}
            </p>
            {/* Círculos de 32px dentro de un área táctil de 44px */}
            <div role="group" aria-label="Color" className="-ml-1.5 flex flex-wrap gap-1.5">
              {visibleColors.map((option) => {
                const available = isAvailable(variants, { sizeId, colorId: option.id })
                const selected = colorId === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => !busy && setColorId(option.id)}
                    disabled={!available}
                    aria-pressed={selected}
                    aria-label={available ? `Color ${option.name}` : `Color ${option.name} (agotado)`}
                    className="flex size-11 items-center justify-center disabled:cursor-not-allowed"
                  >
                    <span
                      className={`relative block size-8 overflow-hidden rounded-full border border-[#d6d6d6] transition-shadow duration-200 ${
                        selected ? 'shadow-[0_0_0_3px_#fff,0_0_0_4.5px_var(--color-ink)]' : ''
                      } ${available ? '' : 'opacity-45'}`}
                      style={{ backgroundColor: option.hex ?? '#f3f2ee' }}
                    >
                      {/* Agotado: línea diagonal */}
                      {!available && (
                        <span aria-hidden="true" className="absolute -inset-x-1 top-1/2 h-px -rotate-45 bg-[#999]" />
                      )}
                      {!option.hex && (
                        <span className="absolute inset-0 flex items-center justify-center text-[9px] font-semibold">
                          {option.name.slice(0, 2)}
                        </span>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* El botón dice qué falta hasta que todo esté elegido */}
      <m.button
        type="button"
        onClick={add}
        disabled={!ready || addToCart.isPending}
        whileTap={ready ? TAP_PRESS : undefined}
        transition={TAP_TRANSITION}
        aria-disabled={busy || undefined}
        className={`relative mt-0.5 h-13 overflow-hidden rounded-lg text-xs font-bold transition-colors duration-[250ms] ${
          // Listo: color del header · Falta elegir: tono suave de la misma familia
          ready
            ? 'bg-header text-white'
            : 'bg-info-soft text-header shadow-[inset_0_0_0_1px_var(--color-info-line)]'
        }`}
      >
        <span className="tracking-[0.08em] transition-opacity duration-150" style={{ opacity: phase ? 0 : 1 }}>
          {buttonLabel}
        </span>
        <AddedOverlay
          phase={phase}
          label={addedLabel}
          title="AGREGADO"
          titleClass="text-xs font-bold tracking-[0.08em]"
          checkClass="size-6"
          tone="dark"
        />
      </m.button>

      <p role="status" className="sr-only">
        {phase === 'in' ? `Agregado a la bolsa${addedLabel ? `: ${addedLabel}` : ''}` : ''}
      </p>

      {addToCart.error && (
        <p role="alert" className="-mt-2 text-xs font-medium text-danger">
          {addToCart.error.message}
        </p>
      )}
    </div>
  )
}

// ─── Contenido según la carga del detalle ───────────────────
interface SheetContentProps {
  productId: number
  onLockChange: (locked: boolean) => void
  onAdded: () => void
}

function SheetContent({ productId, onLockChange, onAdded }: SheetContentProps) {
  const product = useProduct(productId)

  if (product.isPending) {
    return (
      <div aria-busy="true" className="flex flex-col gap-[18px]">
        <span className="sr-only">Cargando tallas</span>
        <div className="flex flex-col gap-2.5">
          <div className="h-3 w-14 animate-pulse rounded bg-surface-soft" />
          <div className="flex gap-2">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-11 w-24 animate-pulse rounded-lg bg-surface-soft" />
            ))}
          </div>
        </div>
        <div className="h-13 animate-pulse rounded-lg bg-surface-soft" />
      </div>
    )
  }

  if (product.error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-2 py-2 text-center">
        <p className="text-sm text-danger">{product.error.message}</p>
        <button type="button" onClick={() => product.refetch()} className="text-sm font-bold underline underline-offset-4">
          Reintentar
        </button>
      </div>
    )
  }

  if (!product.data.inStock) {
    return (
      <div className="flex h-13 items-center justify-center rounded-lg bg-info-soft text-xs font-bold tracking-[0.08em] text-ink-muted shadow-[inset_0_0_0_1px_var(--color-info-line)]">
        AGOTADO
      </div>
    )
  }

  return <SheetPicker product={product.data} onLockChange={onLockChange} onAdded={onAdded} />
}

// ─── La hoja ────────────────────────────────────────────────
interface QuickAddSheetProps {
  product: ProductCardData
  imageSrc?: string // La foto que ya cargó la tarjeta; si no hay, se pide una pequeña
  isOpen: boolean
  onClose: () => void
}

// Pantallas táctiles: el "+" de la tarjeta abre esta hoja. Se elige lo que el producto tenga,
// el botón agrega, se ve "Agregado" y la hoja se cierra (la bolsa del header da un salto)
function QuickAddSheet({ product, imageSrc, isOpen, onClose }: QuickAddSheetProps) {
  const thumbSrc = imageSrc ?? (product.catalogMainUrl ? cloudinaryUrl(product.catalogMainUrl, 150) : null)

  // Mientras se ve "Agregado" no se cierra (ni con el fondo, ni la X, ni deslizando)
  const lockedRef = useRef(false)
  const handleLockChange = (locked: boolean) => {
    lockedRef.current = locked
  }
  const requestClose = () => {
    if (!lockedRef.current) onClose()
  }

  // Deslizar hacia abajo para cerrar: la hoja sigue al dedo (directo al estilo, sin re-render)
  const panelRef = useRef<HTMLDivElement>(null)
  const startYRef = useRef<number | null>(null)

  const handleTouchStart = (e: TouchEvent) => {
    if (lockedRef.current) return
    startYRef.current = e.touches[0].clientY
  }
  const handleTouchMove = (e: TouchEvent) => {
    const panel = panelRef.current
    if (startYRef.current === null || !panel) return
    const distance = Math.max(0, e.touches[0].clientY - startYRef.current)
    panel.style.transition = 'none'
    panel.style.transform = `translateY(${distance}px)`
  }
  const handleTouchEnd = (e: TouchEvent) => {
    const panel = panelRef.current
    if (startYRef.current === null || !panel) return
    const distance = e.changedTouches[0].clientY - startYRef.current
    startYRef.current = null
    panel.style.transition = ''
    panel.style.transform = ''
    if (distance > SWIPE_CLOSE_PX) requestClose()
  }

  return (
    // data-quick-add-sheet: con la hoja abierta no se esconde el scroll de la página (ver index.css).
    // Para que la página no se mueva con el dedo, el fondo y la hoja no aceptan gestos de scroll (touch-none)
    <Dialog open={isOpen} onClose={requestClose} data-quick-add-sheet="" className="relative z-50">
      <DialogBackdrop
        transition
        className="fixed inset-0 touch-none bg-[rgb(20_20_18/0.42)] transition-opacity duration-300 data-closed:opacity-0 motion-reduce:transition-none"
      />
      <div className="fixed inset-x-0 bottom-0 touch-none">
        <DialogPanel
          ref={panelRef}
          transition
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="flex flex-col gap-[18px] rounded-t-[22px] bg-white px-[18px] pb-[calc(22px+env(safe-area-inset-bottom))] pt-2.5 text-ink shadow-[0_-8px_30px_rgb(0_0_0/0.08)] transition-transform duration-[380ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] data-closed:translate-y-[105%] motion-reduce:transition-none"
        >
          {/* Asa: indica que se puede deslizar para cerrar */}
          <span aria-hidden="true" className="h-1 w-9 self-center rounded-full bg-[#ddd]" />

          <div className="flex items-center gap-3.5">
            <div className="flex h-[60px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#f0f0f0] bg-white">
              {thumbSrc ? (
                <img src={thumbSrc} alt="" className="max-h-full max-w-full object-contain" />
              ) : (
                <ImageOff size={18} strokeWidth={1.25} aria-hidden="true" className="text-ink-muted/50" />
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <DialogTitle className="line-clamp-2 text-[13px] font-semibold">{product.name}</DialogTitle>
              <ProductPrice price={product.price} finalPrice={product.finalPrice} discountPercent={product.discountPercent} />
            </div>
            <button
              type="button"
              onClick={requestClose}
              aria-label="Cerrar"
              className="-mr-2.5 flex size-11 shrink-0 items-center justify-center text-ink/80"
            >
              <X size={16} strokeWidth={1.4} aria-hidden="true" />
            </button>
          </div>

          <SheetContent productId={product.id} onLockChange={handleLockChange} onAdded={onClose} />
        </DialogPanel>
      </div>
    </Dialog>
  )
}

export default QuickAddSheet
