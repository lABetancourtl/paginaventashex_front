import { Link } from 'react-router'
import Seo from '../components/Seo'

function NotFoundPage() {
  return (
    <section>
      <Seo title="Página no encontrada" noindex />
      <h1>Página no encontrada</h1>
      <p>La dirección que buscas no existe.</p>
      <Link to="/">Volver al inicio</Link>
    </section>
  )
}

export default NotFoundPage