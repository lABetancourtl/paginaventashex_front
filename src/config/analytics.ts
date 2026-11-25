// ─── Medición de tráfico con Umami ───────────────────────────
// Se activa solo si están las variables VITE_UMAMI_URL y VITE_UMAMI_WEBSITE_ID.
// VITE_UMAMI_URL debe ser una ruta del mismo sitio (ej: "/umami") que el servidor reenvía a Umami:
// así funciona en cualquier dispositivo y los bloqueadores de anuncios no la descartan.
// El panel admin no se cuenta: las visitas a /admin se descartan antes de enviarse.

const umamiUrl = import.meta.env.VITE_UMAMI_URL?.replace(/\/$/, '')
const websiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID

// Dirección del dashboard de Umami, para el enlace "Ver en Umami" del panel admin
export const UMAMI_DASHBOARD_URL = import.meta.env.VITE_UMAMI_DASHBOARD_URL || null

interface UmamiPayload {
  url?: string
  [key: string]: unknown
}

declare global {
  interface Window {
    umamiBeforeSend?: (type: string, payload: UmamiPayload) => UmamiPayload | false
  }
}

function isAdminUrl(url: string | undefined): boolean {
  if (!url) return false
  const path = url.startsWith('http') ? new URL(url).pathname : url
  return path === '/admin' || path.startsWith('/admin/')
}

export function loadAnalytics(): void {
  if (!umamiUrl || !websiteId) return

  window.umamiBeforeSend = (_type, payload) => (isAdminUrl(payload.url) ? false : payload)

  const script = document.createElement('script')
  script.defer = true
  script.src = `${umamiUrl}/script.js`
  script.dataset.websiteId = websiteId
  script.dataset.beforeSend = 'umamiBeforeSend'
  document.head.appendChild(script)
}
