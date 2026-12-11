// Dónde aparece un texto: columnas del footer, franja legal o pestaña del producto
export type ContentGroup = 'About' | 'Help' | 'Legal' | 'Product'

// Grupos de páginas que el admin puede crear (Product son las pestañas del producto, fijas)
export const FOOTER_GROUPS = ['About', 'Help', 'Legal'] as const satisfies readonly ContentGroup[]

export const CONTENT_GROUP_LABELS: Record<ContentGroup, string> = {
  About: 'Sobre la marca',
  Help: 'Ayuda',
  Legal: 'Legal',
  Product: 'Detalle de producto',
}

// Textos de sistema que usa la tienda en el detalle de producto
export const PRODUCT_SHIPPING_SLUG = 'producto-envios'
export const PRODUCT_RETURNS_SLUG = 'producto-devoluciones'

// GET /api/content/settings
export interface StoreSettings {
  companyName: string | null
  nit: string | null
  address: string | null
  email: string | null
  whatsappNumber: string | null // Solo dígitos, con indicativo (573001234567)
  facebookUrl: string | null
  instagramUrl: string | null
  tikTokUrl: string | null
  youTubeUrl: string | null
  spotifyUrl: string | null
  updatedAtUtc: string
}

export type UpdateStoreSettingsRequest = Omit<StoreSettings, 'updatedAtUtc'>

// GET /api/content/pages: enlaces del footer
export interface ContentPageLink {
  slug: string
  title: string
  group: ContentGroup
}

// Un texto completo
export interface ContentPage {
  id: number
  slug: string
  title: string
  body: string // Markdown
  group: ContentGroup
  sortOrder: number
  isPublished: boolean
  isSystem: boolean
  updatedAtUtc: string
}

export interface SaveContentPageRequest {
  slug: string
  title: string
  body: string
  group: ContentGroup
  isPublished: boolean
}

// Dirección pública de una página del footer
export const contentPagePath = (slug: string) => `/info/${slug}`
