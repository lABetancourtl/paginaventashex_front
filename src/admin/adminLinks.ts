import { ChartNoAxesCombined, FileText, FolderTree, LayoutDashboard, LayoutTemplate, Package, Receipt, ShoppingCart, Warehouse } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface AdminLink {
  to: string
  label: string
  description: string
  icon: LucideIcon
  end?: boolean // Solo se marca activo en esa ruta exacta
  children?: AdminSubLink[] // Subitems que se muestran debajo
}

export interface AdminSubLink {
  to: string
  label: string
  end?: boolean
}

export const adminLinks: AdminLink[] = [
  {
    to: '/admin',
    label: 'Dashboard',
    description: 'Resumen de la tienda.',
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: '/admin/productos',
    label: 'Productos',
    description: 'Crea, edita y organiza los productos del catálogo.',
    icon: Package,
  },
  {
    to: '/admin/categorias',
    label: 'Categorías',
    description: 'Gestiona las categorías y subcategorías de la tienda.',
    icon: FolderTree,
  },
  {
    to: '/admin/inventario',
    label: 'Inventario',
    description: 'Stock de todas las variantes, entradas, bajas y ajustes.',
    icon: Warehouse,
    children: [
      { to: '/admin/inventario', label: 'Stock', end: true },
      { to: '/admin/inventario/movimientos', label: 'Movimientos' },
    ],
  },
  {
    to: '/admin/carritos',
    label: 'Carritos',
    description: 'Lo que los clientes tienen en su bolsa y la demanda frente al stock.',
    icon: ShoppingCart,
    children: [
      { to: '/admin/carritos', label: 'Carritos', end: true },
      { to: '/admin/carritos/demanda', label: 'Demanda vs. stock' },
    ],
  },
  {
    to: '/admin/inicio',
    label: 'Página de inicio',
    description: 'Arma el inicio de la tienda con banners y estantes de productos.',
    icon: LayoutTemplate,
  },
  {
    to: '/admin/contenido',
    label: 'Contenido',
    description: 'Contacto, redes, páginas del footer y textos del producto.',
    icon: FileText,
  },
  {
    to: '/admin/pedidos',
    label: 'Pedidos',
    description: 'Revisa los pedidos y cambia su estado.',
    icon: Receipt,
    children: [
      { to: '/admin/pedidos', label: 'Pedidos', end: true },
      { to: '/admin/pedidos/envios', label: 'Envíos' },
    ],
  },
  {
    to: '/admin/estadisticas',
    label: 'Estadísticas',
    description: 'Visitas, horarios y productos y categorías más vistos.',
    icon: ChartNoAxesCombined,
  },
]
