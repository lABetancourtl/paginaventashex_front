import { useState } from 'react'
import { useCartUi } from '../../cart/context/CartUiContext'
import { useAddToCart } from '../../cart/hooks/useCart'
import { findVariant, getColorOptions, getSizeOptions, isAvailable } from '../variants'
import type { ProductDetail } from '../types'
import { ColorPicker, SizePicker } from './VariantSelector'

const LOW_STOCK = 5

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
  // Con o sin sesión: los invitados también tienen bolsa (con su token de carrito)
  const { open: openCart } = useCartUi()
  const addToCart = useAddToCart()

  const handleAdd = () => {
    if (!selected) return
    addToCart.mutate({ variantId: selected.id, quantity: 1 }, { onSuccess: openCart })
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

  const canAdd = product.inStock && selected !== null && selected.stock > 0 && !addToCart.isPending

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

        <button
          type="button"
          onClick={handleAdd}
          disabled={!canAdd}
          className="h-[3.125rem] w-full rounded-lg bg-footer px-6 text-xs font-bold uppercase tracking-[0.08em] text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {buttonLabel}
        </button>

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
