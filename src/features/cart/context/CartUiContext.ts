import { createContext, useContext } from 'react'

export interface CartUiValue {
  isOpen: boolean
  open: () => void
  close: () => void
}

export const CartUiContext = createContext<CartUiValue | null>(null)

// Abre y cierra el panel lateral de la bolsa desde cualquier parte de la tienda
export function useCartUi() {
  const context = useContext(CartUiContext)
  if (!context) throw new Error('useCartUi debe usarse dentro de <CartUiProvider>')
  return context
}
