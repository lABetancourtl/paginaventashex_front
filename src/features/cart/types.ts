// GET /api/cart. Los precios los calcula siempre el backend: no se recalculan aquí
export interface Cart {
  id: number // 0 si el usuario todavía no tiene carrito
  items: CartItem[]
  total: number
}

export interface CartItem {
  id: number // Id del ITEM (se usa en PUT y DELETE), no de la variante
  productId: number
  variantId: number
  productName: string
  productImageUrl: string | null
  sizeName: string | null
  colorName: string | null
  colorHexCode: string | null
  sku: string | null
  productPrice: number // Precio base, sin descuento
  discountPercent: number | null
  finalPrice: number
  quantity: number
  subtotal: number
}

// Tope por item que aplica el backend, además del stock
export const MAX_ITEM_QUANTITY = 100
