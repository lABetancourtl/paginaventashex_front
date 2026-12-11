import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronLeft, ShoppingBag } from 'lucide-react'
import { useAddToCart } from '../../cart/hooks/useCart'
import { useProduct } from '../hooks/useProduct'
import { findVariant, getColorOptions, getSizeOptions, isAvailable } from '../variants'
import type { ProductDetail } from '../types'
import AddedOverlay from './AddedOverlay'
import type { AddedPhase as Phase } from './AddedOverlay'

// Animación de "Agregado": el relleno entra y a los 2,2 s se retira (tarda 420 ms).
// La tarjeta deja la barra a la vista hasta SUCCESS_MS, cuando el relleno ya se fue. "Agregar"
// vuelve después (RESTORE_MS), cuando la barra ya se escondió (180 ms), para que no se alcance a ver
const POP_AT_MS = 380
const POP_END_MS = 560
const LEAVE_AT_MS = 2200
export const SUCCESS_MS = LEAVE_AT_MS + 420
const RESTORE_MS = SUCCESS_MS + 250

// Barra translúcida blanca sobre la foto (con mouse). En pantallas táctiles se usa QuickAddSheet.
// Es un solo botón que pasa por pasos deslizándose de lado: "Agregar" → tallas → colores
const shellClass = [
  'relative h-10 overflow-hidden rounded-lg backdrop-blur-[10px]',
  // Discreta: se nota que está, pero la protagonista es la foto
  'bg-white/60 text-ink-muted',
  // La escala es el pequeño "pop" al terminar de agregar (con rebote)
  '[transition:opacity_180ms_ease-out,scale_320ms_cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none',
  // Relieve: brillo arriba, sombra corta de contacto y otra más difusa
  'shadow-[inset_0_1px_0_rgb(255_255_255/0.4),0_1px_2px_rgb(0_0_0/0.05),0_4px_12px_rgb(0_0_0/0.06)]',
  // Aparece con la tarjeta (mouse encima, foco o recién agregado). La opacidad va aquí y no en el padre
  'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 group-data-[shown=true]/quick-add:opacity-100',
].join(' ')

// Cada paso ocupa toda la barra; el activo queda al centro y los demás se corren a los lados.
// Si las opciones no caben, se alinean a la izquierda y se desplazan de lado
const layerClass = [
  'absolute inset-0 flex items-center justify-center-safe gap-1 overflow-x-auto px-1.5',
  '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
  'transition-[translate,opacity] duration-[320ms] ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none',
].join(' ')

// Radio de 4px: un poco menos que el de la barra (8px), para que las curvas se vean parejas
const chipClass = [
  'flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-sm px-[9px] text-[11px] font-medium whitespace-nowrap transition-colors',
  'hover:bg-ink/5 hover:text-ink',
  'disabled:cursor-not-allowed disabled:text-ink-muted/50 disabled:line-through disabled:hover:bg-transparent',
].join(' ')

// El botón del primer paso: ocupa toda la barra
const mainButtonClass =
  'flex h-7 w-full items-center justify-center gap-2 rounded-sm text-xs font-medium transition-colors hover:bg-ink/4 hover:text-ink disabled:cursor-wait'

// La talla ya elegida (en el paso de colores): crema, como las cajas del detalle, y sirve para volver
const chosenClass =
  'flex h-7 shrink-0 items-center justify-center gap-0.5 rounded-sm bg-surface-soft pl-1.5 pr-[9px] text-[11px] font-medium whitespace-nowrap text-ink shadow-[inset_0_0_0_1px_var(--color-line-soft)] hover:bg-line-soft/50'

const swatchClass = 'rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]'

type Step = 0 | 1 | 2

interface LayerProps {
  index: Step
  step: Step
  // Durante la animación de "Agregado" todos los pasos se desvanecen donde están
  hidden: boolean
  label?: string
  children: ReactNode
}

// Un paso de la barra. Los que no se ven quedan fuera del teclado y de los lectores (inert)
function Layer({ index, step, hidden, label, children }: LayerProps) {
  const active = index === step && !hidden
  return (
    <div
      data-step={index}
      role={label ? 'group' : undefined}
      aria-label={label}
      inert={!active}
      className={layerClass}
      style={{
        translate: hidden ? '0' : `${(index - step) * 40}%`,
        opacity: active ? 1 : 0,
      }}
    >
      {children}
    </div>
  )
}

function SizesSkeleton() {
  return (
    <>
      <span className="sr-only">Cargando tallas</span>
      {[0, 1, 2].map((index) => (
        <span key={index} className="h-7 w-14 shrink-0 animate-pulse rounded-sm bg-ink/8" />
      ))}
    </>
  )
}

// ─── Carga el detalle (las tarjetas no traen variantes) y muestra la barra ──
interface QuickAddProps {
  productId: number
  onAdded?: () => void
  // Cambia cuando el mouse sale de la tarjeta: la barra vuelve al botón "Agregar"
  resetKey?: number
}

function QuickAdd({ productId, onAdded, resetKey }: QuickAddProps) {
  const product = useProduct(productId)
  const addToCart = useAddToCart()
  const [step, setStep] = useState<Step>(0)
  const [sizeId, setSizeId] = useState<number | null>(null)
  const [addedLabel, setAddedLabel] = useState('')
  const [phase, setPhase] = useState<Phase>(null)
  const [pop, setPop] = useState(false)
  const shellRef = useRef<HTMLDivElement>(null)
  const focusOnStep = useRef(false)

  // Al cambiar de paso, el foco pasa a la primera opción del nuevo (el anterior queda inert)
  const go = (next: Step) => {
    focusOnStep.current = true
    setStep(next)
  }
  useEffect(() => {
    if (!focusOnStep.current) return
    focusOnStep.current = false
    shellRef.current
      ?.querySelector<HTMLButtonElement>(`[data-step="${step}"] button:not(:disabled)`)
      ?.focus({ preventScroll: true })
  }, [step])

  // El mouse salió: se vuelve al inicio (el aviso de "Agregado" sigue lo que le quede)
  useEffect(() => {
    setStep(0)
    setSizeId(null)
  }, [resetKey])

  // La animación de "Agregado" sigue sola: pop, se retira y vuelve el botón.
  // Cada fase programa solo lo suyo (al cambiar de fase se limpian los temporizadores de la anterior)
  // reset cambia en cada render: va en una referencia para no reiniciar los temporizadores
  const resetRef = useRef(addToCart.reset)
  resetRef.current = addToCart.reset
  useEffect(() => {
    if (phase === 'in') {
      const timers = [
        setTimeout(() => setPop(true), POP_AT_MS),
        setTimeout(() => setPop(false), POP_END_MS),
        setTimeout(() => setPhase('out'), LEAVE_AT_MS),
      ]
      return () => timers.forEach(clearTimeout)
    }
    if (phase === 'out') {
      const timer = setTimeout(() => {
        setPop(false)
        setPhase(null)
        resetRef.current()
      }, RESTORE_MS - LEAVE_AT_MS)
      return () => clearTimeout(timer)
    }
  }, [phase])

  const data: ProductDetail | undefined = product.data
  const variants = data?.variants ?? []
  const sizes = getSizeOptions(variants)
  const colors = getColorOptions(variants)
  const hasManyColors = colors.length > 1
  const singleVariant = !!data && sizes.length === 0 && !hasManyColors
  const busy = addToCart.isPending

  const add = (size: number | null, color: number | null) => {
    const variant = findVariant(variants, size, color)
    if (!variant || variant.stock <= 0) return
    const label = [variant.sizeName, hasManyColors ? variant.colorName : null].filter(Boolean).join(' · ')
    addToCart.mutate(
      { variantId: variant.id, quantity: 1 },
      {
        onSuccess: () => {
          setAddedLabel(label)
          setPhase('in')
          setStep(0)
          setSizeId(null)
          onAdded?.()
        },
        // Ante un error se vuelve al primer paso, donde se muestra el mensaje
        onError: () => setStep(0),
      },
    )
  }

  const chooseSize = (id: number) => {
    // Con un solo color (o ninguno), la talla es lo último por elegir: agrega
    if (!hasManyColors) return add(id, colors[0]?.id ?? null)
    setSizeId(id)
    go(2)
  }

  // ─── Paso 0: "Agregar" (o el error) ───────────────────────
  let first: ReactNode
  if (addToCart.error) {
    first = (
      <>
        <p
          role="alert"
          title={addToCart.error.message}
          className="min-w-0 flex-1 truncate px-1.5 text-[11px] font-medium text-danger"
        >
          {addToCart.error.message}
        </p>
        <button type="button" onClick={addToCart.reset} className={`${chipClass} underline underline-offset-4`}>
          Volver
        </button>
      </>
    )
  } else if (product.error) {
    first = (
      <button
        type="button"
        onClick={() => product.refetch()}
        className="w-full px-3 text-[11px] text-danger underline underline-offset-4"
      >
        No se pudieron cargar las tallas. Reintentar
      </button>
    )
  } else if (data && !data.inStock) {
    first = (
      <p className="w-full px-3 text-center text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
        Agotado
      </p>
    )
  } else {
    first = (
      <button
        type="button"
        onClick={() => (singleVariant ? add(null, colors[0]?.id ?? null) : go(1))}
        disabled={busy}
        className={mainButtonClass}
      >
        <ShoppingBag size={15} strokeWidth={1.25} aria-hidden="true" />
        {busy ? 'Agregando...' : 'Agregar'}
      </button>
    )
  }

  // ─── Paso 1: tallas (o colores, si el producto no tiene tallas) ───
  let second: ReactNode = <SizesSkeleton />
  if (data && sizes.length > 0) {
    second = sizes.map((size) => {
      const available = isAvailable(variants, { sizeId: size.id })
      return (
        <button
          key={size.id}
          type="button"
          onClick={() => chooseSize(size.id)}
          disabled={!available || busy}
          aria-label={available ? `Talla ${size.name}` : `Talla ${size.name} (agotada)`}
          className={chipClass}
        >
          {size.name}
        </button>
      )
    })
  } else if (data && hasManyColors) {
    second = colors.map((color) => {
      const available = isAvailable(variants, { colorId: color.id })
      return (
        <button
          key={color.id}
          type="button"
          onClick={() => add(null, color.id)}
          disabled={!available || busy}
          title={color.name}
          aria-label={available ? `Color ${color.name}` : `Color ${color.name} (agotado)`}
          className={chipClass}
        >
          {color.hex && (
            <span aria-hidden="true" className={`size-3.5 ${swatchClass}`} style={{ backgroundColor: color.hex }} />
          )}
          {color.name}
        </button>
      )
    })
  }

  // ─── Paso 2: colores de la talla elegida ──────────────────
  const size = sizes.find((option) => option.id === sizeId)
  const sizeColors =
    sizeId === null ? [] : colors.filter((color) => variants.some((v) => v.sizeId === sizeId && v.colorId === color.id))
  const third = size && (
    <>
      <button
        type="button"
        onClick={() => go(1)}
        aria-label={`Cambiar talla (elegida: ${size.name})`}
        className={chosenClass}
      >
        <ChevronLeft size={14} strokeWidth={2} aria-hidden="true" />
        {size.name}
      </button>
      <div className="flex flex-1 items-center justify-evenly gap-1">
        {sizeColors.map((color) => {
          const available = isAvailable(variants, {
            sizeId,
            colorId: color.id,
          })
          return (
            <button
              key={color.id}
              type="button"
              onClick={() => add(sizeId, color.id)}
              disabled={!available || busy}
              title={available ? color.name : `${color.name} (agotado)`}
              aria-label={available ? `Color ${color.name}` : `Color ${color.name} (agotado)`}
              className={`${chipClass} disabled:opacity-35 ${color.hex ? '!px-1' : ''}`}
            >
              {color.hex ? (
                <span className={`size-[18px] ${swatchClass}`} style={{ backgroundColor: color.hex }} />
              ) : (
                color.name
              )}
            </button>
          )
        })}
      </div>
    </>
  )

  return (
    <div
      ref={shellRef}
      aria-busy={busy || product.isPending}
      className={shellClass}
      style={{ scale: pop ? '1.04' : '1' }}
    >
      <Layer index={0} step={step} hidden={phase !== null}>
        {first}
      </Layer>
      <Layer
        index={1}
        step={step}
        hidden={phase !== null}
        label={sizes.length > 0 || !data ? 'Elegir talla' : 'Elegir color'}
      >
        {second}
      </Layer>
      <Layer index={2} step={step} hidden={phase !== null} label="Color">
        {third}
      </Layer>
      <AddedOverlay phase={phase} label={addedLabel} />
      {/* Para lectores de pantalla (la animación es solo visual) */}
      <p role="status" className="sr-only">
        {phase === 'in' ? `Agregado a la bolsa${addedLabel ? `: ${addedLabel}` : ''}` : ''}
      </p>
    </div>
  )
}

export default QuickAdd
