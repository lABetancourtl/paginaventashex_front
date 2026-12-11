import { SITE_DESCRIPTION, SITE_LOCALE, SITE_NAME, SITE_URL } from '../config/site'
import { toMetaDescription } from '../utils/seo'

interface SeoProps {
  // Sin el nombre de la tienda: se agrega solo ("Body manga larga | Tisoro")
  title?: string
  description?: string
  // Ruta de la página para la URL canónica (ej: "/producto/12")
  path?: string
  // URL absoluta de la imagen para la vista previa al compartir
  image?: string | null
  type?: 'website' | 'product'
  // Páginas que no deben aparecer en buscadores (cuenta, admin, 404)
  noindex?: boolean
}

// Etiquetas del <head> de cada página. React 19 las sube solo al <head>
// y las quita al salir de la página, así que no hace falta otra librería
function Seo({ title, description = SITE_DESCRIPTION, path, image, type = 'website', noindex = false }: SeoProps) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME
  const metaDescription = toMetaDescription(description)

  if (noindex) {
    return (
      <>
        <title>{fullTitle}</title>
        <meta name="robots" content="noindex, nofollow" />
      </>
    )
  }

  // Las URLs canónicas deben ser absolutas: sin dominio configurado no se ponen
  const url = SITE_URL && path !== undefined ? `${SITE_URL}${path}` : null

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={metaDescription} />
      {url && <link rel="canonical" href={url} />}

      {/* Vista previa al compartir (WhatsApp, Facebook, X...) */}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content={SITE_LOCALE} />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={metaDescription} />
      {url && <meta property="og:url" content={url} />}
      {image && <meta property="og:image" content={image} />}
      <meta name="twitter:card" content={image ? 'summary_large_image' : 'summary'} />
    </>
  )
}

export default Seo
