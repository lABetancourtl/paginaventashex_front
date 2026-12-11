// ─── Datos generales de la tienda ────────────────────────────
// PROVISIONAL: reemplazar por los datos reales
export const SITE_NAME = 'Tisoro'

// ─── SEO ─────────────────────────────────────────────────────
// Dominio público sin "/" al final (ej: https://tisoro.com). Vacío en desarrollo:
// sin él no se generan URLs canónicas, porque deben ser absolutas
export const SITE_URL = (import.meta.env.VITE_SITE_URL ?? '').replace(/\/+$/, '')

// PROVISIONAL: descripción por defecto (inicio y páginas sin una propia)
export const SITE_DESCRIPTION =
  'Ropa para bebés y niños en Colombia. Envíos a todo el país y cambios fáciles.'

export const SITE_LOCALE = 'es_CO'

// Redes, contacto y páginas del footer: se editan desde el admin (Contenido) y vienen de /api/content
