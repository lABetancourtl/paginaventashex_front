import { NavLink } from 'react-router'
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { SITE_NAME } from '../../config/site'
import { adminLinks } from '../adminLinks'
import { useNavGroups } from '../useNavGroups'
import AdminThemeToggle from './AdminThemeToggle'

export function AdminBrand({ showName = true }: { showName?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-admin-ink text-sm font-semibold text-admin-on-ink"
      >
        {SITE_NAME.charAt(0)}
      </span>
      {showName && (
        <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-admin-ink">{SITE_NAME}</span>
      )}
    </span>
  )
}

// Curva suave "ease-out" larga: arranca ágil y frena con calma
const EASE = 'ease-[cubic-bezier(0.32,0.72,0,1)]'

// El padding horizontal deja el ícono centrado en el menú colapsado (64px),
// así los íconos no se mueven al abrir o cerrar
const itemClass =
  'group relative flex h-[38px] w-full items-center gap-3 overflow-hidden rounded-lg px-[13px] text-sm transition-colors'

interface AdminSidebarProps {
  collapsed: boolean
  onToggle: () => void
}

// Menú lateral del computador: se despliega con nombres o se colapsa a solo íconos
function AdminSidebar({ collapsed, onToggle }: AdminSidebarProps) {
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose
  const toggleLabel = collapsed ? 'Expandir menú' : 'Colapsar menú'
  const groups = useNavGroups()

  // Los textos se desvanecen rápido al cerrar y aparecen con un poco de retraso al abrir,
  // para que nunca se vean cortados mientras cambia el ancho
  const fadeClass = `whitespace-nowrap transition-opacity ${
    collapsed ? 'opacity-0 duration-100' : 'opacity-100 delay-100 duration-200'
  }`

  return (
    <aside
      className={`sticky top-0 hidden h-dvh shrink-0 flex-col gap-0.5 overflow-hidden border-r border-admin-line bg-admin-surface px-2.5 py-3 transition-[width] duration-300 ${EASE} md:flex`}
      style={{ width: 'var(--admin-sidebar-w)' }}
    >
      {/* Cabecera: marca + botón de colapsar; colapsado solo queda el botón de expandir */}
      <div className="mb-4 flex h-9 items-center">
        <NavLink
          to="/admin"
          end
          aria-label="Ir al dashboard"
          aria-hidden={collapsed}
          tabIndex={collapsed ? -1 : undefined}
          className={`flex min-w-0 flex-1 items-center overflow-hidden pl-1.5 ${fadeClass} ${
            collapsed ? 'pointer-events-none' : ''
          }`}
        >
          <AdminBrand />
        </NavLink>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={toggleLabel}
          title={toggleLabel}
          className={`flex size-9 shrink-0 items-center justify-center rounded-lg text-admin-gray-600 transition-[margin,background-color,color] duration-300 ${EASE} hover:bg-admin-hover hover:text-admin-ink ${
            collapsed ? 'mr-1' : 'mr-0'
          }`}
        >
          <ToggleIcon size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Administración" className="flex flex-col gap-0.5">
        {adminLinks.map(({ to, label, icon: Icon, end, children }) => {
          // Colapsado no hay espacio para subitems: el ícono lleva a la primera página del grupo
          const isGroup = children !== undefined && !collapsed
          const open = isGroup && groups.isOpen(to)
          const groupId = `admin-nav-${to.replaceAll('/', '-')}`

          return (
          <div key={to} className="flex flex-col gap-0.5">
            {isGroup ? (
              <button
                type="button"
                onClick={() => groups.toggle(to)}
                aria-expanded={open}
                aria-controls={groupId}
                className={`${itemClass} ${
                  groups.inSection(to)
                    ? 'font-semibold text-admin-ink hover:bg-admin-hover'
                    : 'text-admin-gray-600 hover:bg-admin-hover hover:text-admin-ink'
                }`}
              >
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
                <span className={`flex-1 truncate text-left ${fadeClass}`}>{label}</span>
                <ChevronDown
                  size={15}
                  strokeWidth={2}
                  aria-hidden="true"
                  className={`shrink-0 text-admin-gray-500 transition-transform duration-200 ${open ? 'rotate-180' : ''} ${fadeClass}`}
                />
              </button>
            ) : (
              <NavLink
                to={to}
                end={end}
                title={collapsed ? label : undefined}
                className={({ isActive }) =>
                  `${itemClass} ${
                    isActive
                      ? 'bg-admin-active font-semibold text-admin-ink'
                      : 'text-admin-gray-600 hover:bg-admin-hover hover:text-admin-ink'
                  }`
                }
              >
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
                <span className={`flex-1 truncate ${fadeClass}`}>{label}</span>
              </NavLink>
            )}

            {/* Subitems: se despliegan y repliegan con una animación de alto */}
            {isGroup && (
              <div
                id={groupId}
                inert={!open}
                className={`grid transition-[grid-template-rows,opacity] duration-200 ${EASE} ${
                  open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
              <div className="flex min-h-0 flex-col gap-0.5 overflow-hidden">
                {children.map((child) => (
                  <NavLink
                    key={child.to}
                    to={child.to}
                    end={child.end}
                    className={({ isActive }) =>
                      `flex h-8 items-center rounded-lg pl-[44px] pr-3 text-[13px] transition-colors ${
                        isActive
                          ? 'bg-admin-active font-semibold text-admin-ink'
                          : 'text-admin-gray-600 hover:bg-admin-hover hover:text-admin-ink'
                      }`
                    }
                  >
                    <span className="truncate">{child.label}</span>
                  </NavLink>
                ))}
              </div>
              </div>
            )}
          </div>
          )
        })}
      </nav>

      <div className="flex-1" />

      {/* Al final del menú: cambiar entre modo claro y oscuro */}
      <AdminThemeToggle
        className={`${itemClass} text-admin-gray-600 hover:bg-admin-hover hover:text-admin-ink`}
        labelClassName={`flex-1 truncate text-left ${fadeClass}`}
      />
    </aside>
  )
}

export default AdminSidebar
