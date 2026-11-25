import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Menu as MenuHeadless, MenuButton, MenuItem, MenuItems } from '@headlessui/react'
import { ExternalLink, LogOut, Menu, Search } from 'lucide-react'
import Modal from '../../components/Modal'
import ModalTopBar from '../../components/ModalTopBar'
import UserAvatar from '../../components/UserAvatar'
import { useAuth } from '../../features/auth/hooks/useAuth'
import AdminNav from './AdminNav'
import { AdminBrand } from './AdminSidebar'
import {
  adminIconButtonClass,
  adminMenuItemClass,
  adminMenuPanelClass,
} from '../adminStyles'

// Barra superior del panel: buscador de productos, accesos y cuenta
function AdminTopBar() {
  const navigate = useNavigate()
  const { session, logout } = useAuth()
  const [query, setQuery] = useState('')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const closeMenu = () => setIsMenuOpen(false)

  // El buscador lleva a la lista de productos filtrada
  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const value = query.trim()
    navigate(value ? `/admin/productos?q=${encodeURIComponent(value)}` : '/admin/productos')
    setQuery('')
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2.5 border-b border-admin-line bg-admin-surface px-3 md:px-6">
      <button
        type="button"
        onClick={() => setIsMenuOpen(true)}
        aria-label="Abrir menú"
        aria-haspopup="dialog"
        className={`${adminIconButtonClass} size-10 md:hidden`}
      >
        <Menu size={20} strokeWidth={1.6} aria-hidden="true" />
      </button>

      {/* En computador la marca va en el menú lateral */}
      <Link to="/admin" aria-label="Ir al dashboard" className="shrink-0 md:hidden">
        <AdminBrand />
      </Link>

      <form role="search" onSubmit={handleSearch} className="hidden max-w-[460px] flex-1 md:block">
        <label htmlFor="admin-global-search" className="sr-only">
          Buscar productos
        </label>
        <div className="relative">
          <Search
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-admin-gray-500"
          />
          <input
            id="admin-global-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar productos por nombre…"
            className="h-[38px] w-full rounded-[9px] border border-admin-line bg-admin-bg pl-9 pr-3 text-sm text-admin-ink placeholder:text-admin-gray-500 transition-[border-color,box-shadow,background-color] hover:border-admin-gray-200 focus:border-admin-accent focus:bg-admin-surface focus:outline-none focus:ring-4 focus:ring-admin-accent/10"
          />
        </div>
      </form>

      <div className="ml-auto flex items-center gap-2">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ver tienda (se abre en otra pestaña)"
          className="hidden h-[38px] items-center gap-1.5 whitespace-nowrap rounded-[9px] px-3 text-sm font-medium text-admin-gray-700 transition-colors hover:bg-admin-hover sm:flex"
        >
          <ExternalLink size={16} strokeWidth={1.75} aria-hidden="true" />
          Ver tienda
        </a>

        {session && (
          <MenuHeadless>
            <MenuButton
              aria-label="Menú de la cuenta"
              className="ml-1 rounded-full ring-2 ring-transparent transition hover:ring-admin-line data-open:ring-admin-accent/30"
            >
              <UserAvatar seed={session.email} size={34} className="ring-1 ring-admin-line" />
            </MenuButton>
            <MenuItems anchor={{ to: 'bottom end', gap: 8 }} className={`${adminMenuPanelClass} w-64`}>
              <div className="mb-1 border-b border-admin-row-line px-2.5 pb-2.5 pt-1.5">
                <p className="text-xs text-admin-gray-500">Sesión iniciada como</p>
                <p className="truncate text-sm font-medium text-admin-ink">{session.email}</p>
              </div>
              <MenuItem>
                <Link to="/" className={adminMenuItemClass}>
                  <ExternalLink size={15} strokeWidth={1.75} aria-hidden="true" className="text-admin-gray-600" />
                  Ir a la tienda
                </Link>
              </MenuItem>
              <MenuItem>
                <button type="button" onClick={logout} className={adminMenuItemClass}>
                  <LogOut size={15} strokeWidth={1.75} aria-hidden="true" className="text-admin-gray-600" />
                  Cerrar sesión
                </button>
              </MenuItem>
            </MenuItems>
          </MenuHeadless>
        )}
      </div>

      {/* Menú del celular */}
      <Modal
        isOpen={isMenuOpen}
        onClose={closeMenu}
        ariaLabel="Menú de administración"
        size="fullscreen"
        showCloseButton={false}
        className="admin-themed"
        topBar={
          <ModalTopBar onClose={closeMenu} closeLabel="Cerrar menú">
            Administración
          </ModalTopBar>
        }
      >
        <div className="flex min-h-full flex-col">
          <AdminNav onNavigate={closeMenu} />
        </div>
      </Modal>
    </header>
  )
}

export default AdminTopBar
