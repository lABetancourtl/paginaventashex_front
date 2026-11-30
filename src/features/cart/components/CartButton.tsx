import { ShoppingBag } from 'lucide-react'
import { headerIconButtonClass } from '../../../layouts/headerStyles'
import { useCartUi } from '../context/CartUiContext'
import { useCartCount } from '../hooks/useCart'

// Ícono de la bolsa en el header, con las unidades que lleva
function CartButton({ className = '' }: { className?: string }) {
  const { open } = useCartUi()
  const count = useCartCount()
  const label = count > 0 ? `Bolsa de compras, ${count} ${count === 1 ? 'producto' : 'productos'}` : 'Bolsa de compras'

  return (
    <button
      type="button"
      onClick={open}
      aria-label={label}
      aria-haspopup="dialog"
      className={`relative ${headerIconButtonClass} ${className}`}
    >
      <ShoppingBag size={20} strokeWidth={1.5} aria-hidden="true" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e4e6e3] px-1 text-[0.625rem] font-bold tabular-nums text-header shadow-sm"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  )
}

export default CartButton
