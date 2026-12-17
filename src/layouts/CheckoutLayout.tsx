import { Link, Outlet, ScrollRestoration } from 'react-router'
import { Lock } from 'lucide-react'
import LoginModal from '../features/auth/components/LoginModal'
import { SITE_NAME } from '../config/site'

// Layout del checkout: sin menú ni buscador, para que el cliente se concentre en terminar la compra
function CheckoutLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-cart-chrome text-ink">
      <header className="bg-header pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto grid h-12 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-4">
          <span />
          <Link
            to="/"
            className="text-sm font-extrabold uppercase tracking-wider focus-visible:outline-white md:text-base"
          >
            {SITE_NAME}
          </Link>
          <p className="flex items-center justify-end gap-1.5 text-[0.625rem] font-bold uppercase tracking-wide sm:text-xs">
            <Lock size={14} strokeWidth={2} aria-hidden="true" />
            <span>
              Compra <span className="hidden sm:inline">100% </span>segura
            </span>
          </p>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <ScrollRestoration />
      <LoginModal />
    </div>
  )
}

export default CheckoutLayout
