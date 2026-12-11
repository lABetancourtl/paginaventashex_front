import { useState } from 'react'
import { FileText, Settings2 } from 'lucide-react'
import AdminPageHeader from '../components/AdminPageHeader'
import AdminTabs from '../components/AdminTabs'
import type { AdminTab } from '../components/AdminTabs'
import StoreSettingsForm from '../components/content/StoreSettingsForm'
import ContentPagesManager from '../components/content/ContentPagesManager'
import { adminPanelClass } from '../adminStyles'
import { useAdminContentPages, useStoreSettings } from '../../features/content/hooks/useContent'
import { SITE_NAME } from '../../config/site'

type ContentTab = 'settings' | 'pages'

const TABS: AdminTab<ContentTab>[] = [
  { value: 'settings', label: 'Configuración', icon: Settings2 },
  { value: 'pages', label: 'Páginas y textos', icon: FileText },
]

function LoadingPanel() {
  return <div aria-busy="true" aria-label="Cargando" className={`${adminPanelClass} h-80 animate-pulse`} />
}

function ErrorPanel({ message }: { message: string }) {
  return <p className={`${adminPanelClass} p-6 text-sm text-admin-danger`}>{message}</p>
}

// Contenido de la tienda: contacto, redes, páginas del footer y textos del producto
function AdminContentPage() {
  const [tab, setTab] = useState<ContentTab>('settings')
  const [selected, setSelected] = useState<number | 'new' | null>(null)
  const settings = useStoreSettings()
  const pages = useAdminContentPages()

  return (
    <>
      <title>{`Contenido | Admin ${SITE_NAME}`}</title>
      <AdminPageHeader
        title="Contenido"
        description="Datos de contacto, redes, páginas del footer y textos del detalle de producto."
      />

      <div className="mb-5">
        <AdminTabs label="Secciones de contenido" tabs={TABS} value={tab} onChange={setTab} />
      </div>

      {tab === 'settings' &&
        (settings.isPending ? (
          <LoadingPanel />
        ) : settings.error ? (
          <ErrorPanel message={settings.error.message} />
        ) : (
          <StoreSettingsForm key={settings.data.updatedAtUtc} settings={settings.data} />
        ))}

      {tab === 'pages' &&
        (pages.isPending ? (
          <LoadingPanel />
        ) : pages.error ? (
          <ErrorPanel message={pages.error.message} />
        ) : (
          <ContentPagesManager pages={pages.data} selected={selected} onSelect={setSelected} />
        ))}
    </>
  )
}

export default AdminContentPage
