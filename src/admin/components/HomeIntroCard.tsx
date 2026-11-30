import { useId, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ImagePlus, Sparkles } from 'lucide-react'
import {
  activateHomeSection,
  createHomeSection,
  deactivateHomeSection,
  deleteHomeItem,
  uploadHomeItem,
} from '../../features/home/services/homeService'
import { useHomeItems } from '../../features/home/hooks/useHomeAdmin'
import { homeKeys } from '../../features/home/queryKeys'
import { HOME_INTRO_TITLE } from '../../features/home/intro'
import type { HomeSectionAdmin } from '../../features/home/types'
import { cloudinaryUrl } from '../../utils/cloudinary'
import { ApiRequestError } from '../../api/client'
import { BANNER_IMAGE_TYPES, validateBannerMobileFile } from '../homeSections'
import { useAdminToast } from '../toast/toastContext'
import AdminSwitch from './AdminSwitch'
import AdminUploadProgress from './AdminUploadProgress'
import AdminConfirmDialog from './AdminConfirmDialog'
import { adminPanelClass } from '../adminStyles'

const smallButtonClass =
  'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-admin-gray-200 bg-admin-surface px-2.5 text-xs font-medium text-admin-ink transition-colors hover:bg-admin-bg'

interface HomeIntroCardProps {
  intro: HomeSectionAdmin | undefined // La sección reservada; undefined si aún no existe
}

// Foto de la animación de entrada de la tienda (solo computador). Se guarda en una sección
// reservada (ver features/home/intro.ts) que no sale como bloque. Lleva una sola imagen.
function HomeIntroCard({ intro }: HomeIntroCardProps) {
  const inputId = useId()
  const toast = useAdminToast()
  const queryClient = useQueryClient()
  const { data: items, isPending: itemsPending } = useHomeItems(intro?.id ?? 0, intro !== undefined)
  const item = items?.[0]

  // "Subiendo… 40%", "Quitando…", etc.; null = sin tarea en curso
  const [status, setStatus] = useState<string | null>(null)
  // Progreso de la subida de la foto; null = no se está subiendo
  const [uploadPercent, setUploadPercent] = useState<number | null>(null)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const busy = status !== null

  const refresh = () => queryClient.invalidateQueries({ queryKey: homeKeys.all })

  const errorMessage = (err: unknown) =>
    err instanceof ApiRequestError ? err.message : 'No se pudo completar, intenta de nuevo.'

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // Permite volver a elegir el mismo archivo
    if (!file) return

    const problem = validateBannerMobileFile(file)
    if (problem) {
      toast({ tone: 'error', message: problem })
      return
    }

    try {
      setStatus('Preparando…')
      // La primera vez se crea la sección reservada
      const sectionId = intro?.id ?? (await createHomeSection({ type: 'Products', title: HOME_INTRO_TITLE }))
      // Solo admite una imagen: la anterior se quita antes de subir la nueva
      if (item) {
        setStatus('Quitando la imagen anterior…')
        await deleteHomeItem(sectionId, item.id)
      }
      setStatus('Subiendo… 0%')
      setUploadPercent(0)
      await uploadHomeItem(sectionId, file, null, (percent) => {
        setUploadPercent(percent)
        setStatus(percent < 100 ? `Subiendo… ${percent}%` : 'Procesando…')
      })
      // Recién creado nace oculto: con la primera foto se publica
      if (!intro) await activateHomeSection(sectionId)
      toast({ message: item ? 'Imagen de la animación reemplazada.' : 'Animación de entrada publicada.' })
    } catch (err) {
      toast({ tone: 'error', message: errorMessage(err) })
    } finally {
      setStatus(null)
      setUploadPercent(null)
      refresh()
    }
  }

  const handleRemove = async () => {
    if (!intro || !item) return
    setConfirmRemove(false)
    try {
      setStatus('Quitando…')
      await deleteHomeItem(intro.id, item.id)
      toast({ message: 'Imagen quitada: la tienda ya no muestra la animación.' })
    } catch (err) {
      toast({ tone: 'error', message: errorMessage(err) })
    } finally {
      setStatus(null)
      refresh()
    }
  }

  const handleToggle = async () => {
    if (!intro) return
    try {
      setStatus(intro.isActive ? 'Ocultando…' : 'Publicando…')
      await (intro.isActive ? deactivateHomeSection(intro.id) : activateHomeSection(intro.id))
      toast({ message: intro.isActive ? 'Animación oculta en la tienda.' : 'Animación visible en la tienda.' })
    } catch (err) {
      toast({ tone: 'error', message: errorMessage(err) })
    } finally {
      setStatus(null)
      refresh()
    }
  }

  const isLive = intro?.isActive === true && item !== undefined

  return (
    <section aria-labelledby={`${inputId}-title`} className={`${adminPanelClass} p-4`}>
      <div className="mb-3 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 id={`${inputId}-title`} className="flex items-center gap-1.5 text-[15px] font-semibold text-admin-ink">
            <Sparkles size={15} strokeWidth={1.75} aria-hidden="true" className="text-admin-accent" />
            Animación de entrada
          </h2>
          <p className="mt-0.5 text-xs text-admin-gray-500">
            {status ?? (isLive ? 'Se ve en computador al abrir la tienda' : 'No se muestra en la tienda')}
          </p>
        </div>
        {intro && item && (
          <AdminSwitch
            size="sm"
            tone="ink"
            checked={intro.isActive}
            disabled={busy}
            label={intro.isActive ? 'Ocultar la animación de la tienda' : 'Mostrar la animación en la tienda'}
            onChange={handleToggle}
          />
        )}
      </div>

      {/* Miniatura con la proporción de una pantalla de computador */}
      <div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-[10px] bg-admin-active">
        {item ? (
          <img
            src={cloudinaryUrl(item.url, 640)}
            alt="Imagen de la animación de entrada"
            className={`size-full object-cover transition-opacity ${intro?.isActive ? '' : 'opacity-60'}`}
            style={{ objectPosition: '42% 40%' }}
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1 px-4 text-center text-xs text-admin-gray-500">
            {intro && itemsPending ? (
              'Cargando…'
            ) : (
              <>
                <ImagePlus size={20} strokeWidth={1.5} aria-hidden="true" />
                Sin imagen
              </>
            )}
          </div>
        )}
        {item && (
          <span className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-lg font-bold tracking-[0.04em] text-white [text-shadow:0_2px_12px_rgba(14,32,34,.35)]">
            TISORO
          </span>
        )}
        {/* Barra de subida sobre la miniatura */}
        {uploadPercent !== null && (
          <div className="absolute inset-x-0 bottom-0 bg-admin-surface/85 px-3 py-2 backdrop-blur-sm">
            <AdminUploadProgress percent={uploadPercent} label="Progreso de la imagen de la animación" />
          </div>
        )}
      </div>

      <input
        id={inputId}
        type="file"
        accept={BANNER_IMAGE_TYPES.join(',')}
        onChange={handleFile}
        disabled={busy}
        className="sr-only"
      />
      <div className="flex flex-wrap items-center gap-1.5">
        <label htmlFor={inputId} className={`${smallButtonClass} ${busy ? 'pointer-events-none opacity-50' : ''}`}>
          <ImagePlus size={13} strokeWidth={1.75} aria-hidden="true" />
          {item ? 'Reemplazar imagen' : 'Subir imagen'}
        </label>
        {item && (
          <button
            type="button"
            onClick={() => setConfirmRemove(true)}
            disabled={busy}
            className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-medium text-admin-danger transition-colors hover:bg-admin-danger-soft disabled:opacity-50"
          >
            Quitar
          </button>
        )}
      </div>
      <p className="mt-2.5 text-[11px] leading-relaxed text-admin-gray-500">
        Una sola imagen, horizontal y en buena resolución (ideal 2400 px de ancho). Ocupa toda la pantalla y se
        recorta para llenarla. JPG, PNG, WebP o GIF hasta 10 MB.
      </p>

      <AdminConfirmDialog
        isOpen={confirmRemove}
        title="¿Quitar la imagen de la animación?"
        message="La tienda dejará de mostrar la animación de entrada hasta que subas otra imagen."
        confirmLabel="Quitar"
        loadingLabel="Quitando..."
        isLoading={false}
        error={null}
        onConfirm={handleRemove}
        onCancel={() => setConfirmRemove(false)}
      />
    </section>
  )
}

export default HomeIntroCard
