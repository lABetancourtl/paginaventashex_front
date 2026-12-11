import { useEffect, useState } from 'react'
import { useCartUi } from '../../cart/context/CartUiContext'
import { useAddToCart } from '../../cart/hooks/useCart'
import { findVariant, getColorOptions, getSizeOptions, isAvailable } from '../variants'
import type { ProductDetail } from '../types'
import { ColorPicker, SizePicker } from './VariantSelector'
import AddedOverlay from './AddedOverlay'
import type { AddedPhase } from './AddedOverlay'
import { m } from 'motion/react'
import { TAP_PRESS, TAP_TRANSITION } from '../../../components/motion/tap'

const LOW_STOCK = 5
// Cuánto se ve "Agregado" en el botón antes de volver a "Agregar a la bolsa"
const ADDED_VISIBLE_MS = 1800
const ADDED_LEAVE_MS = 450

interface ProductPurchasePanelProps {
  product: ProductDetail
}

function ProductPurchasePanel({ product }: ProductPurchasePanelProps) {
  const { variants } = product
  const sizes = getSizeOptions(variants)
  const colors = getColorOptions(variants)

  // El color empieza en el primero con stock; la talla la elige el cliente
  const [colorId, setColorId] = useState<number | null>(() => {
    if (colors.length === 0) return null
    return colors.find((color) => isAvailable(variants, { colorId: color.id }))?.id ?? colors[0].id
  })
  const [sizeId, setSizeId] = useState<number | null>(null)

  const handleColorChange = (id: number) => {
    setColorId(id)
    addToCart.reset()
    // Si la talla elegida no existe en el nuevo color, se deselecciona
    if (sizeId !== null && !isAvailable(variants, { sizeId, colorId: id })) {
      setSizeId(null)
    }
  }

  const handleSizeChange = (id: number) => {
    setSizeId(id)
    addToCart.reset()
  }

  // Estado derivado: la variante elegida
  const selected = findVariant(variants, sizeId, colorId)

  // ─── Agregar a la bolsa ───────────────────────────────────
  // Con o sin sesión: los invitados también tienen bolsa (con su token de carrito).
  // La bolsa NO se abre sola: el botón confirma con "Agregado" y el cliente sigue comprando;
  // debajo queda un acceso a "Ver bolsa" por si quiere revisarla
  const { open: openCart } = useCartUi()
  const addToCart = useAddToCart()
  const [phase, setPhase] = useState<AddedPhase>(null)
  const [addedLabel, setAddedLabel] = useState('')

  useEffect(() => {
    if (phase === null) return
    const timer = setTimeout(
      () => setPhase(phase === 'in' ? 'out' : null),
      phase === 'in' ? ADDED_VISIBLE_MS : ADDED_LEAVE_MS,
    )
    return () => clearTimeout(timer)
  }, [phase])

  const handleAdd = () => {
    if (!selected) return
    const variant = selected
    addToCart.mutate(
      { variantId: variant.id, quantity: 1 },
      {
        onSuccess: () => {
          setAddedLabel([variant.sizeName, colors.length > 1 ? variant.colorName : null].filter(Boolean).join(' · '))
          setPhase('in')
        },
      },
    )
  }

  // ─── Disponibilidad ───────────────────────────────────────
  let stockText = 'Disponible'
  let stockClass = 'text-sale-ink'

  if (!product.inStock || (selected && selected.stock <= 0)) {
    stockText = 'Agotado'
    stockClass = 'text-danger'
  } else if (selected && selected.stock <= LOW_STOCK) {
    stockText = `¡Últimas ${selected.stock} unidades!`
    stockClass = 'text-sale-ink'
  }

  // ─── Texto del botón según lo que falta ───────────────────
  let buttonLabel = 'Agregar a la bolsa'
  if (!product.inStock) buttonLabel = 'Agotado'
  else if (colors.length > 0 && colorId === null) buttonLabel = 'Selecciona un color'
  else if (sizes.length > 0 && sizeId === null) buttonLabel = 'Selecciona una talla'
  else if (selected && selected.stock <= 0) buttonLabel = 'Agotado'
  else if (addToCart.isPending) buttonLabel = 'Agregando...'

  const canAdd = product.inStock && selected !== null && selected.stock > 0 && !addToCart.isPending && phase === null

  return (
    <div className="space-y-5">
      {colors.length > 0 && (
        <ColorPicker colors={colors} variants={variants} selectedId={colorId} onChange={handleColorChange} />
      )}

      {sizes.length > 0 && (
        <SizePicker
          sizes={sizes}
          variants={variants}
          colorId={colorId}
          selectedId={sizeId}
          onChange={handleSizeChange}
        />
      )}

      <div className="space-y-2.5">
        {/* Disponibilidad con un punto del mismo color */}
        <p role="status" className={`flex items-center gap-1.5 text-xs font-medium ${stockClass}`}>
          <span aria-hidden="true" className="size-[7px] rounded-full bg-current" />
          {stockText}
        </p>

        <m.button
          type="button"
          onClick={handleAdd}
          disabled={!canAdd}
          whileTap={canAdd ? TAP_PRESS : undefined}
          transition={TAP_TRANSITION}
          // Mientras se ve "Agregado" el botón no se atenúa (está deshabilitado solo para no duplicar)
          className={`relative h-[3.125rem] w-full overflow-hidden rounded-lg bg-footer px-6 text-xs font-bold uppercase tracking-[0.08em] text-white hover:opacity-90 disabled:cursor-not-allowed ${
            phase ? '' : 'disabled:opacity-60'
          }`}
        >
          <span className="transition-opacity duration-150" style={{ opacity: phase ? 0 : 1 }}>
            {buttonLabel}
          </span>
          <AddedOverlay
            phase={phase}
            label={addedLabel}
            title="AGREGADO"
            titleClass="text-xs font-bold tracking-[0.08em]"
            checkClass="size-6"
            tone="header"
          />
        </m.button>

        <p role="status" className="sr-only">
          {phase === 'in' ? `Agregado a la bolsa${addedLabel ? `: ${addedLabel}` : ''}` : ''}
        </p>

        {/* Acceso a la bolsa tras agregar, sin abrirla a la fuerza.
            Su espacio está reservado siempre (alto fijo): al aparecer solo se funde,
            así no empuja hacia abajo lo que hay debajo. invisible = tampoco se enfoca con Tab */}
        <p
          className={`h-4 text-center text-xs leading-4 text-ink-muted transition-[opacity,visibility] duration-300 motion-reduce:transition-none ${
            addToCart.isSuccess ? 'visible opacity-100' : 'invisible opacity-0'
          }`}
        >
          Producto agregado a tu bolsa.{' '}
          <button
            type="button"
            onClick={openCart}
            className="font-bold text-header underline underline-offset-2 hover:opacity-75"
          >
            Ver bolsa
          </button>
        </p>

        {/* Mensaje del backend tal cual (ej: "No hay suficiente stock. Stock disponible: 3.") */}
        {addToCart.error && (
          <p role="alert" className="text-xs font-medium text-danger">
            {addToCart.error.message}
          </p>
        )}

        {selected && <p className="text-[0.625rem] text-ink-muted">Ref. {selected.sku}</p>}
      </div>
    </div>
  )
}

export default ProductPurchasePanel
