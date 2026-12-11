import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react'
import { ImageOff, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { useAuth } from '../../auth/hooks/useAuth'
import { useCartUi } from '../context/CartUiContext'
import { useCart, useClearCart, useRemoveCartItem, useUpdateCartItem } from '../hooks/useCart'
import { MAX_ITEM_QUANTITY } from '../types'
import type { CartItem } from '../types'
import ProductPrice from '../../catalog/components/ProductPrice'
import ConfirmDialog from '../../../components/ConfirmDialog'
import { primaryButtonClass } from '../../../components/formStyles'
import { cloudinaryUrl } from '../../../utils/cloudinary'
import { AnimatePresence, m } from 'motion/react'
import RollingNumber from '../../../components/RollingNumber'
import FreeShippingBar from './FreeShippingBar'

const stepButtonClass =
  'flex size-8 items-center justify-center text-ink transition-colors hover:bg-line/40 disabled:cursor-not-allowed disabled:opacity-35'

// ─── Una línea de la bolsa ──────────────────────────────────
interface CartLineProps {
  item: CartItem
  error: string | undefined
  isBusy: boolean
  onQuantity: (quantity: number) => void
  onRemove: () => void
  onNavigate: () => void
}

function CartLine({ item, error, isBusy, onQuantity, onRemove, onNavigate }: CartLineProps) {
  const variant = [item.colorName, item.sizeName].filter(Boolean).join(' · ')
  const productHref = `/producto/${item.productId}`

  return (
    // Al quitarla de la bolsa, la línea se desvanece y se cierra el hueco (no salta de golpe)
    <m.li
      className="flex gap-3.5 overflow-hidden py-4"
      exit={{ opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0 }}
      transition={{ duration: 0.28 }}
    >
      <Link
        to={productHref}
        onClick={onNavigate}
        className="flex aspect-[4/5] w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-soft"
      >
        {item.productImageUrl ? (
          <img
            src={cloudinaryUrl(item.productImageUrl, 200)}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <ImageOff size={20} strokeWidth={1.25} aria-hidden="true" className="text-ink-muted/50" />
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <Link to={productHref} onClick={onNavigate} className="line-clamp-2 text-sm font-semibold hover:underline">
              {item.productName}
            </Link>
            {variant && (
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
                {item.colorHexCode && (
                  <span
                    aria-hidden="true"
                    className="size-3 shrink-0 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: item.colorHexCode }}
                  />
                )}
                {variant}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onRemove}
            disabled={isBusy}
            aria-label={`Quitar ${item.productName} de la bolsa`}
            className="-mr-1.5 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-line/40 hover:text-ink disabled:opacity-40"
          >
            <Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <ProductPrice price={item.productPrice} finalPrice={item.finalPrice} discountPercent={item.discountPercent} />

        <div className="mt-auto flex items-center justify-between gap-2">
          <div className="flex items-center rounded-full border border-line" role="group" aria-label="Cantidad">
            <button
              type="button"
              onClick={() => onQuantity(item.quantity - 1)}
              disabled={isBusy || item.quantity <= 1}
              aria-label="Quitar una unidad"
              className={`${stepButtonClass} rounded-l-full`}
            >
              <Minus size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <span className="w-7 text-center text-sm font-semibold tabular-nums" aria-live="polite">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onQuantity(item.quantity + 1)}
              disabled={isBusy || item.quantity >= MAX_ITEM_QUANTITY}
              aria-label="Agregar una unidad"
              className={`${stepButtonClass} rounded-r-full`}
            >
              <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
          <span className={`text-sm font-bold tabular-nums transition-opacity ${isBusy ? 'opacity-50' : ''}`}>
            <RollingNumber value={item.subtotal} currency />
          </span>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        )}
      </div>
    </m.li>
  )
}

// ─── El panel ───────────────────────────────────────────────
function CartDrawer() {
  const { isOpen, open, close } = useCartUi()
  const { isAuthenticated, isLoginOpen, openLogin } = useAuth()
  const cart = useCart()
  const updateItem = useUpdateCartItem()
  const removeItem = useRemoveCartItem()
  const clear = useClearCart()

  const [errors, setErrors] = useState<Record<number, string>>({})
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set())
  const [confirmClear, setConfirmClear] = useState(false)

  const setBusy = (id: number, busy: boolean) =>
    setBusyIds((prev) => {
      const next = new Set(prev)
      if (busy) next.add(id)
      else next.delete(id)
      return next
    })

  const setError = (id: number, message: string | null) =>
    setErrors((prev) => {
      const next = { ...prev }
      if (message) next[id] = message
      else delete next[id]
      return next
    })

  const changeQuantity = (item: CartItem, quantity: number) => {
    setError(item.id, null)
    setBusy(item.id, true)
    updateItem.mutate(
      { itemId: item.id, quantity },
      {
        onError: (error) => setError(item.id, error.message),
        onSettled: () => setBusy(item.id, false),
      },
    )
  }

  const remove = (item: CartItem) => {
    setError(item.id, null)
    setBusy(item.id, true)
    removeItem.mutate(item.id, {
      onError: (error) => setError(item.id, error.message),
      onSettled: () => setBusy(item.id, false),
    })
  }

  const handleClear = () =>
    clear.mutate(undefined, {
      onSuccess: () => {
        setConfirmClear(false)
        setErrors({})
      },
    })

  const items = cart.data?.items ?? []
  const count = items.reduce((sum, item) => sum + item.quantity, 0)

  // El checkout exige sesión: el invitado inicia sesión (su bolsa se fusiona con la
  // de su cuenta) y al entrar se le vuelve a abrir la bolsa para continuar
  const resumeAfterLoginRef = useRef(false)

  useEffect(() => {
    if (!resumeAfterLoginRef.current) return
    if (isAuthenticated) {
      resumeAfterLoginRef.current = false
      open()
    } else if (!isLoginOpen) {
      resumeAfterLoginRef.current = false // Cerró el login sin entrar
    }
    // open cambia en cada render; solo importa reaccionar al login
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, isLoginOpen])

  const startCheckout = () => {
    if (!isAuthenticated) {
      close()
      resumeAfterLoginRef.current = true
      openLogin()
    }
    // Con sesión: el checkout (POST /api/orders) se conectará cuando construyamos esa pantalla
  }

  let content
  if (cart.isPending) {
    content = (
      <ul className="space-y-4 px-5 py-4" aria-busy="true">
        {[0, 1, 2].map((index) => (
          <li key={index} className="flex gap-3.5">
            <div className="aspect-[4/5] w-20 animate-pulse rounded-lg bg-surface-soft" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="h-3.5 w-3/4 animate-pulse rounded bg-surface-soft" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-surface-soft" />
            </div>
          </li>
        ))}
      </ul>
    )
  } else if (cart.error) {
    content = (
      <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <p className="text-sm text-danger">{cart.error.message}</p>
        <button type="button" onClick={() => cart.refetch()} className="text-sm font-bold underline underline-offset-4">
          Reintentar
        </button>
      </div>
    )
  } else if (items.length === 0) {
    content = (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <ShoppingBag size={36} strokeWidth={1} aria-hidden="true" className="text-ink-muted" />
        <p className="text-sm font-bold uppercase tracking-wide">Tu bolsa está vacía</p>
        <p className="text-sm text-ink-muted">Explora el catálogo y agrega lo que te guste.</p>
        <Link to="/" onClick={close} className={`${primaryButtonClass} mt-2 text-center`}>
          Seguir comprando
        </Link>
      </div>
    )
  } else {
    content = (
      <>
        {/* Fija arriba de la lista: es lo primero que ve el cliente y no se va al desplazar */}
        <FreeShippingBar total={cart.data.total} className="shrink-0 border-b border-line px-5 py-3" />
        <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto px-5">
          {/* initial={false}: al abrir la bolsa las líneas ya están; solo se anima la salida */}
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <CartLine
                key={item.id}
                item={item}
                error={errors[item.id]}
                isBusy={busyIds.has(item.id)}
                onQuantity={(quantity) => changeQuantity(item, quantity)}
                onRemove={() => remove(item)}
                onNavigate={close}
              />
            ))}
          </AnimatePresence>
        </ul>

        <div className="shrink-0 space-y-3 border-t border-line px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-bold uppercase tracking-wide">Total</span>
            <span
              className={`text-lg font-bold tabular-nums transition-opacity ${cart.isFetching ? 'opacity-50' : ''}`}
            >
              <RollingNumber value={cart.data.total} currency />
            </span>
          </div>
          <p className="text-xs text-ink-muted">
            {isAuthenticated
              ? 'El envío se calcula al finalizar la compra.'
              : 'Inicia sesión para finalizar la compra. Tu bolsa se guarda en tu cuenta.'}
          </p>
          <button type="button" onClick={startCheckout} disabled={isAuthenticated} className={primaryButtonClass}>
            Finalizar compra
          </button>
          <button
            type="button"
            onClick={() => {
              clear.reset()
              setConfirmClear(true)
            }}
            className="w-full py-1 text-xs font-medium text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            Vaciar bolsa
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <Dialog open={isOpen} onClose={close} className="relative z-50">
        <DialogBackdrop
          transition
          className="fixed inset-0 bg-ink/35 transition-opacity duration-300 ease-out data-closed:opacity-0 data-leave:duration-200 data-leave:ease-in motion-reduce:transition-none"
        />
        <div className="fixed inset-0 flex justify-end">
          <DialogPanel
            transition
            className="flex h-full w-full max-w-md flex-col bg-canvas text-ink shadow-2xl will-change-transform transition-transform duration-[380ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-closed:translate-x-full data-leave:duration-[240ms] data-leave:ease-[cubic-bezier(0.4,0,1,1)] motion-reduce:transition-none"
          >
            <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line pl-5 pr-2 pt-[env(safe-area-inset-top)]">
              <DialogTitle className="flex-1 text-sm font-extrabold uppercase tracking-wider">
                Tu bolsa
                {count > 0 && <span className="ml-1.5 font-semibold text-ink-muted">({count})</span>}
              </DialogTitle>
              <button
                type="button"
                onClick={close}
                aria-label="Cerrar bolsa"
                className="flex size-10 items-center justify-center rounded-full hover:bg-line/50"
              >
                <X size={22} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
            {content}
          </DialogPanel>
        </div>
      </Dialog>

      <ConfirmDialog
        isOpen={confirmClear}
        title="¿Vaciar la bolsa?"
        message="Se quitarán todos los productos de tu bolsa."
        confirmLabel="Vaciar"
        loadingLabel="Vaciando..."
        isLoading={clear.isPending}
        error={clear.error?.message ?? null}
        onConfirm={handleClear}
        onCancel={() => setConfirmClear(false)}
      />
    </>
  )
}

export default CartDrawer
