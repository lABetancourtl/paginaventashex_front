import { createBrowserRouter } from 'react-router'
import MainLayout from '../layouts/MainLayout'
import AccountLayout from '../layouts/AccountLayout'
import RequireAuth from './RequireAuth'
import HomePage from '../pages/HomePage'
import ProfilePage from '../pages/ProfilePage'
import ProfileEditPage from '../pages/ProfileEditPage'
import AddressesPage from '../pages/AddressesPage'
import OrdersPage from '../pages/OrdersPage'
import OrderDetailPage from '../pages/OrderDetailPage'
import AuthenticationPage from '../pages/AuthenticationPage'
import NotFoundPage from '../pages/NotFoundPage'
import AddressCreatePage from '../pages/AddressCreatePage'
import AddressEditPage from '../pages/AddressEditPage'
import AccountHomePage from '../pages/AccountHomePage'
import CategoryPage from '../pages/CategoryPage'
import ProductDetailPage from '../pages/ProductDetailPage'
import ContentPage from '../pages/ContentPage'
import CheckoutLayout from '../layouts/CheckoutLayout'
import CheckoutPage from '../pages/CheckoutPage'
import CheckoutResultPage from '../pages/CheckoutResultPage'
import { lazy, Suspense } from 'react'

// ─── Panel de administración: se descarga solo al entrar a /admin ───
const AdminLayout = lazy(() => import('../admin/layouts/AdminLayout'))
const AdminHomePage = lazy(() => import('../admin/pages/AdminHomePage'))
const AdminPlaceholderPage = lazy(() => import('../admin/pages/AdminPlaceholderPage'))
const AdminCategoriesPage = lazy(() => import('../admin/pages/AdminCategoriesPage'))
const AdminProductsPage = lazy(() => import('../admin/pages/AdminProductsPage'))
const AdminProductCreatePage = lazy(() => import('../admin/pages/AdminProductCreatePage'))
const AdminProductEditPage = lazy(() => import('../admin/pages/AdminProductEditPage'))
const AdminHomeEditorPage = lazy(() => import('../admin/pages/AdminHomeEditorPage'))
const AdminAnalyticsPage = lazy(() => import('../admin/pages/AdminAnalyticsPage'))
const AdminInventoryPage = lazy(() => import('../admin/pages/AdminInventoryPage'))
const AdminInventoryMovementsPage = lazy(() => import('../admin/pages/AdminInventoryMovementsPage'))
const AdminCartsPage = lazy(() => import('../admin/pages/AdminCartsPage'))
const AdminCartDemandPage = lazy(() => import('../admin/pages/AdminCartDemandPage'))
const AdminCartDetailPage = lazy(() => import('../admin/pages/AdminCartDetailPage'))
const AdminContentPage = lazy(() => import('../admin/pages/AdminContentPage'))
const AdminShippingPage = lazy(() => import('../admin/pages/AdminShippingPage'))

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage />, handle: { fullWidth: true, flushTop: true } },
      {
        path: 'categoria/:slug',
        element: <CategoryPage />,
        handle: { fullWidth: true, hideHeaderOnScroll: true },
      },
      {
        path: 'producto/:id',
        element: <ProductDetailPage />,
        handle: { fullWidth: true, hideHeaderOnScroll: true },
      },
      // Páginas de texto del footer (las crea y edita el admin)
      { path: 'info/:slug', element: <ContentPage /> },

      // Rutas para cualquier usuario con sesión
      {
        element: <RequireAuth />,
        children: [
          {
            path: 'cuenta',
            element: <AccountLayout />,
            children: [
              // "/cuenta" sola redirige a "/cuenta/perfil"
              { index: true, element: <AccountHomePage /> },
              { path: 'perfil', element: <ProfilePage /> },
              { path: 'perfil/editar', element: <ProfileEditPage /> },
              { path: 'pedidos', element: <OrdersPage /> },
              { path: 'pedidos/:id', element: <OrderDetailPage /> },
              { path: 'direcciones', element: <AddressesPage /> },
              { path: 'direcciones/nueva', element: <AddressCreatePage /> },
              { path: 'direcciones/:id/editar', element: <AddressEditPage /> },
              { path: 'autenticacion', element: <AuthenticationPage /> },
            ],
          },
        ],
      },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
  
  // ─── Finalizar compra: layout propio, sin menú (con sesión o como invitado) ───
  {
    path: '/checkout',
    element: <CheckoutLayout />,
    children: [
      { index: true, element: <CheckoutPage /> },
      { path: 'resultado', element: <CheckoutResultPage /> },
    ],
  },

  // ─── Panel de administración: fuera del layout de la tienda ───
  {
    path: '/admin',
    element: (
      <Suspense fallback={<p className="p-6 text-sm text-ink-muted">Cargando panel...</p>}>
        <AdminLayout />
      </Suspense>
    ),
    children: [
      { index: true, element: <AdminHomePage /> },
      { path: 'productos', element: <AdminProductsPage /> },
      { path: 'productos/nuevo', element: <AdminProductCreatePage /> },
      { path: 'productos/:id', element: <AdminProductEditPage /> },
      { path: 'categorias', element: <AdminCategoriesPage /> },
      // Un solo editor: el :id opcional solo indica qué bloque está seleccionado
      { path: 'inicio/:id?', element: <AdminHomeEditorPage /> },
      { path: 'inventario', element: <AdminInventoryPage /> },
      { path: 'inventario/movimientos', element: <AdminInventoryMovementsPage /> },
      { path: 'carritos', element: <AdminCartsPage /> },
      { path: 'carritos/demanda', element: <AdminCartDemandPage /> },
      { path: 'carritos/:id', element: <AdminCartDetailPage /> },
      { path: 'pedidos', element: <AdminPlaceholderPage title="Pedidos" /> },
      { path: 'pedidos/envios', element: <AdminShippingPage /> },
      // Destino de los enlaces "Pedido #123" del historial de stock, hasta que exista el detalle
      { path: 'pedidos/:id', element: <AdminPlaceholderPage title="Pedido" /> },
      { path: 'estadisticas', element: <AdminAnalyticsPage /> },
      { path: 'contenido', element: <AdminContentPage /> },
    ],
  },
])