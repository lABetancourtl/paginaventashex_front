import { SITE_URL } from '../../../config/site'
import { toMetaDescription } from '../../../utils/seo'
import type { CategoryContext } from '../categoryTree'
import { categoryPath } from '../catalogNav'
import type { ProductDetail } from '../types'

interface ProductJsonLdProps {
  product: ProductDetail
  images: string[]
  context: CategoryContext | null
}

// Las URLs de los datos estructurados deben ser absolutas
function absolute(path: string): string | undefined {
  return SITE_URL ? `${SITE_URL}${path}` : undefined
}

// Migas de pan para los buscadores: Inicio › Categoría › Subcategoría › Producto
function buildBreadcrumb(product: ProductDetail, context: CategoryContext) {
  const steps: { name: string; path: string }[] = [{ name: 'Inicio', path: '/' }]
  steps.push({ name: context.root.name, path: categoryPath(context.root.slug) })
  if (context.current.id !== context.root.id) {
    steps.push({ name: context.current.name, path: categoryPath(context.current.slug) })
  }
  steps.push({ name: product.name, path: `/producto/${product.id}` })

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: steps.map((step, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: step.name,
      item: absolute(step.path),
    })),
  }
}

// Datos estructurados (schema.org) del producto: permiten que Google muestre
// precio y disponibilidad en el resultado. Describen solo lo que se ve en la página
function ProductJsonLd({ product, images, context }: ProductJsonLdProps) {
  const url = absolute(`/producto/${product.id}`)

  const data: object[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description ? toMetaDescription(product.description, 5000) : undefined,
      image: images.length > 0 ? images : undefined,
      sku: String(product.id),
      category: product.categoryName,
      url,
      offers: {
        '@type': 'Offer',
        price: product.finalPrice,
        priceCurrency: 'COP',
        availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
        url,
      },
    },
  ]

  if (context) data.push(buildBreadcrumb(product, context))

  // "<" escapado: un texto con "</script>" no puede cerrar la etiqueta antes de tiempo
  const json = JSON.stringify(data).replace(/</g, '\\u003c')

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}

export default ProductJsonLd
