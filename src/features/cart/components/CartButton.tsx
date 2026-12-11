import { useEffect, useRef, useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { headerIconButtonClass } from '../../../layouts/headerStyles'
import { useCartUi } from '../context/CartUiContext'
import { useCart, useCartCount } from '../hooks/useCart'
import RollingNumber from '../../../components/RollingNumber'

// Ícono de la bolsa en el header, con las unidades que lleva
function CartButton({ className = '' }: { className?: string }) {
  const { open } = useCartUi()
  const count = useCartCount()
  // Cuando llega algo a la bolsa, el ícono da un pequeño salto
  // (no al cargar la página: el conteo se compara solo desde que el carrito llegó)
  const loaded = useCart().data !== undefined
  const [bump, setBump] = useState(false)
  const prevCountRef = useRef<number | null>(null)
  useEffect(() => {
    if (!loaded) return
    const grew = prevCountRef.current !== null && count > prevCountRef.current
    prevCountRef.current = count
    if (!grew) return
    setBump(true)
    const timer = setTimeout(() => setBump(false), 350)
    return () => clearTimeout(timer)
  }, [count, loaded])
  const label = count > 0 ? `Bolsa de compras, ${count} ${count === 1 ? 'producto' : 'productos'}` : 'Bolsa de compras'

  return (
    <button
      type="button"
      onClick={open}
      aria-label={label}
      aria-haspopup="dialog"
      className={`relative ${headerIconButtonClass} ${className}`}
    >
      <ShoppingBag
        size={20}
        strokeWidth={1.5}
        aria-hidden="true"
        className={`transition-[scale] duration-[350ms] ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none ${bump ? 'scale-125' : ''}`}
      />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e4e6e3] px-1 text-[0.625rem] font-bold tabular-nums text-header shadow-sm"
        >
          {count > 99 ? '99+' : <RollingNumber value={count} />}
        </span>
      )}
    </button>
  )
}

export default CartButton
