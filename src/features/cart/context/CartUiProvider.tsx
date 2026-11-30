import { useState } from 'react'
import type { ReactNode } from 'react'
import { CartUiContext } from './CartUiContext'

export function CartUiProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const value = { isOpen, open: () => setIsOpen(true), close: () => setIsOpen(false) }
  return <CartUiContext.Provider value={value}>{children}</CartUiContext.Provider>
}
