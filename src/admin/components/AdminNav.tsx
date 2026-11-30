import { Link, NavLink } from 'react-router'
import { ChevronDown, LogOut, Store } from 'lucide-react'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { adminLinks } from '../adminLinks'
import { useNavGroups } from '../useNavGroups'
import UserAvatar from '../../components/UserAvatar'
import AdminThemeToggle from './AdminThemeToggle'

const itemBase = 'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors'
const inactiveClass = 'text-admin-gray-600 hover:bg-admin-hover hover:text-admin-ink'

interface AdminNavProps {
  onNavigate?: () => void
}

// Menú completo con nombres: se usa en el celular
function AdminNav({ onNavigate }: AdminNavProps) {
  const { session, logout } = useAuth()
  const groups = useNavGroups()

  const handleLogout = () => {
    onNavigate?.()
    logout()
  }

  return (
    <div className="flex flex-1 flex-col">
      <nav aria-label="Administración" className="flex-1 px-4 py-4">
        <ul className="space-y-1">
          {adminLinks.map(({ to, label, description, icon: Icon, end, children }) => {
            const open = children !== undefined && groups.isOpen(to)
            const groupId = `admin-mobile-nav-${to.replaceAll('/', '-')}`
            const content = (
              <>
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
                <span className="min-w-0 flex-1 text-left">
                  <span className="block">{label}</span>
                  <span className="block truncate text-xs font-normal text-admin-gray-500">{description}</span>
                </span>
              </>
            )

            return (
            <li key={to}>
              {children ? (
                // Grupo: al presionarlo se despliegan o repliegan sus subitems
                <button
                  type="button"
                  onClick={() => groups.toggle(to)}
                  aria-expanded={open}
                  aria-controls={groupId}
                  className={`${itemBase} ${groups.inSection(to) ? 'font-semibold text-admin-ink hover:bg-admin-hover' : inactiveClass}`}
                >
                  {content}
                  <ChevronDown
                    size={16}
                    strokeWidth={2}
                    aria-hidden="true"
                    className={`shrink-0 text-admin-gray-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                  />
                </button>
              ) : (
                <NavLink
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `${itemBase} ${isActive ? 'bg-admin-active font-semibold text-admin-ink' : inactiveClass}`
                  }
                >
                  {content}
                </NavLink>
              )}
              {children && (
                <div
                  id={groupId}
                  inert={!open}
                  className={`grid transition-[grid-template-rows,opacity] duration-200 ${
                    open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                <ul className="min-h-0 space-y-1 overflow-hidden pt-1">
                  {children.map((child) => (
                    <li key={child.to}>
                      <NavLink
                        to={child.to}
                        end={child.end}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          `flex w-full items-center rounded-lg py-2.5 pl-[42px] pr-3 text-sm transition-colors ${
                            isActive ? 'bg-admin-active font-semibold text-admin-ink' : inactiveClass
                          }`
                        }
                      >
                        {child.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
                </div>
              )}
            </li>
            )
          })}
        </ul>
      </nav>

      <div className="space-y-1 border-t border-admin-line px-4 py-4">
        {session && (
          <div className="mb-2 flex items-center gap-3 px-3">
            <UserAvatar seed={session.email} size={32} className="ring-1 ring-admin-line" />
            <p className="min-w-0 truncate text-sm text-admin-muted">{session.email}</p>
          </div>
        )}
        <Link to="/" onClick={onNavigate} className={`${itemBase} ${inactiveClass}`}>
          <Store size={18} strokeWidth={1.6} aria-hidden="true" />
          Ver tienda
        </Link>
        <button type="button" onClick={handleLogout} className={`${itemBase} ${inactiveClass}`}>
          <LogOut size={18} strokeWidth={1.6} aria-hidden="true" />
          Cerrar sesión
        </button>
        <AdminThemeToggle className={`${itemBase} ${inactiveClass}`} />
      </div>
    </div>
  )
}

export default AdminNav
