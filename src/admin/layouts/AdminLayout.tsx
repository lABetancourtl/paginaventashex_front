import { Suspense, useState } from 'react'
import type { CSSProperties } from 'react'
import { Outlet, ScrollRestoration, useMatches } from 'react-router'
import AdminGate from '../components/AdminGate'
import AdminSidebar from '../components/AdminSidebar'
import AdminTopBar from '../components/AdminTopBar'
import AdminToaster from '../toast/AdminToaster'
import Seo from '../../components/Seo'
import type { RouteHandle } from '../../routes/routeHandle'
import { AdminThemeContext, useAdminThemeState, useApplyAdminTheme } from '../theme/adminTheme'
import { LazyMotion, domMax } from 'motion/react'

const COLLAPSED_KEY = 'admin-sidebar-collapsed'

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}

function AdminLayout() {
  // ¿La página pidió todo el espacio, sin márgenes? (ej: el editor de la página de inicio)
  const isFullBleed = useMatches().some((match) => (match.handle as RouteHandle | undefined)?.adminFullBleed)

  // El menú lateral recuerda si el admin lo dejó colapsado
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0')
      } catch {
        // Sin almacenamiento: solo dura esta sesión
      }
      return next
    })
  }

  // Modo claro u oscuro del panel
  const themeState = useAdminThemeState()
  useApplyAdminTheme(themeState.theme)

  // Ancho del menú lateral; lo usan también las barras fijas de las páginas
  const layoutStyle = { '--admin-sidebar-w': collapsed ? '64px' : '232px' } as CSSProperties

  return (
    <AdminThemeContext value={themeState}>
      <Seo title="Administración" noindex />
      {/* El panel suma las animaciones de layout de motion (pestaña activa que se desliza,
          avisos que se reacomodan). Este archivo se carga aparte: la tienda no las descarga */}
      <LazyMotion features={domMax}>
      <AdminGate>
        <AdminToaster>
          <div style={layoutStyle} className="min-h-screen bg-admin-bg text-admin-ink md:flex md:items-start">
            <AdminSidebar collapsed={collapsed} onToggle={toggleCollapsed} />

            <div className="min-w-0 flex-1">
              <AdminTopBar />
              <main>
                <div className={isFullBleed ? 'w-full' : 'mx-auto w-full max-w-[2000px] px-4 py-6 md:px-6 md:py-8 xl:px-8'}>
                  {/* Cada página del panel también se carga de forma diferida */}
                  <Suspense fallback={<p className="text-sm text-admin-muted">Cargando...</p>}>
                    <Outlet />
                  </Suspense>
                </div>
              </main>
            </div>
          </div>
        </AdminToaster>
        <ScrollRestoration />
      </AdminGate>
      </LazyMotion>
    </AdminThemeContext>
  )
}

export default AdminLayout
