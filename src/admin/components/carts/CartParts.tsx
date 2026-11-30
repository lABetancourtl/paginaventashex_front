import { NavLink } from 'react-router'
import { ImageOff } from 'lucide-react'
import type { CartOwnerType } from '../../../features/adminCarts/types'
import { cloudinaryUrl } from '../../../utils/cloudinary'
import StatusBadge from '../StatusBadge'

// ─── Pestañas de la sección: Carritos · Demanda vs. stock ────
const tabClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex shrink-0 items-center rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
    isActive
      ? 'bg-admin-accent/10 text-admin-accent ring-1 ring-admin-accent/25'
      : 'text-admin-muted hover:bg-admin-bg hover:text-admin-text'
  }`

export function CartSectionTabs() {
  return (
    <nav
      aria-label="Secciones de carritos"
      className="mb-5 inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg border border-admin-line bg-admin-surface p-0.5 [scrollbar-width:none]"
    >
      <NavLink to="/admin/carritos" end className={tabClass}>
        Carritos
      </NavLink>
      <NavLink to="/admin/carritos/demanda" className={tabClass}>
        Demanda vs. stock
      </NavLink>
    </nav>
  )
}

// ─── Badge Usuario / Invitado ────────────────────────────────
export function CartTypeBadge({ type }: { type: CartOwnerType }) {
  return type === 'User' ? <StatusBadge tone="info">Usuario</StatusBadge> : <StatusBadge tone="neutral">Invitado</StatusBadge>
}

// ─── Miniatura del producto ──────────────────────────────────
export function ProductThumb({ url, size = 'size-10' }: { url: string | null; size?: string }) {
  return (
    <span className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-admin-bg`}>
      {url ? (
        <img src={cloudinaryUrl(url, 120)} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <ImageOff size={16} strokeWidth={1.5} aria-hidden="true" className="text-admin-gray-400" />
      )}
    </span>
  )
}
