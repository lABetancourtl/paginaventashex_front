import { useId, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { ArrowLeft, ArrowRight, ImagePlus, Link2, Monitor, Smartphone, Trash2 } from 'lucide-react'
import AdminConfirmDialog from './AdminConfirmDialog'
import HomeCategorySelect from './HomeCategorySelect'
import AdminUploadProgress from './AdminUploadProgress'
import { ApiRequestError } from '../../api/client'
import { cloudinaryUrl } from '../../utils/cloudinary'
import {
  useDeleteHomeItem,
  useRemoveHomeItemMobile,
  useReorderHomeItem,
  useSetHomeItemMobile,
  useUpdateHomeItemLink,
  useUploadHomeItem,
} from '../../features/home/hooks/useHomeAdmin'
import type { AdminCategoryNode } from '../../features/catalog/types'
import type { HomeItemAdmin } from '../../features/home/types'
import { useAdminToast } from '../toast/toastContext'
import {
  BANNER_IMAGE_TYPES,
  isCategoryUsable,
  BANNER_VIDEO_TYPES,
  MAX_BANNER_IMAGE_MB,
  MAX_BANNER_ITEMS,
  MAX_BANNER_VIDEO_MB,
  uploadErrorMessage,
  validateBannerFile,
  validateBannerMobileFile,
} from '../homeSections'
import { cloudinaryResizeAfter } from '../../utils/cloudinary'
import { detectMobileAspect, mobileAspectOf } from '../../features/home/mobileAspect'

const tileButtonClass =
  'inline-flex size-8 items-center justify-center rounded-lg text-admin-gray-600 transition-colors hover:bg-admin-hover hover:text-admin-ink disabled:cursor-not-allowed disabled:opacity-40'

interface UploadProgress {
  current: number
  total: number
  fileName: string
  percent: number
}

// ─── Un medio del banner ────────────────────────────────────
interface BannerTileProps {
  item: HomeItemAdmin
  index: number
  total: number
  tree: AdminCategoryNode[]
  isBusy: boolean
  isSavingLink: boolean
  onMove: (direction: -1 | 1) => void
  onLinkChange: (categoryId: number | null) => void
  onDelete: () => void
  // Versión para celular: solo cuando el banner tiene un único medio
  canHaveMobile: boolean
  mobileStatus: string | null // "Subiendo… 40%" o "Quitando…"; null = sin tarea en curso
  mobilePercent: number | null // Progreso de la subida de la versión celular; null = no se está subiendo
  onMobileFile: (file: File) => void
  onMobileRemove: () => void
}

const mobileButtonClass =
  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-admin-gray-200 bg-admin-surface px-2.5 text-xs font-medium text-admin-ink transition-colors hover:bg-admin-bg'

function BannerTile({
  item,
  index,
  total,
  tree,
  isBusy,
  isSavingLink,
  onMove,
  onLinkChange,
  onDelete,
  canHaveMobile,
  mobileStatus,
  mobilePercent,
  onMobileFile,
  onMobileRemove,
}: BannerTileProps) {
  const selectId = useId()
  const mobileInputId = useId()
  const mobileBusy = isBusy || mobileStatus !== null
  const handleMobileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // Permite volver a elegir el mismo archivo
    if (file) onMobileFile(file)
  }
  const linkInactive = item.categoryId !== null && !isCategoryUsable(tree, item.categoryId)
  const kind = item.mediaType === 'Video' ? 'Video' : 'Imagen'

  return (
    <li className="space-y-2.5 rounded-[10px] border border-admin-line bg-admin-surface p-2.5">
      {/* Cabecera: número y tipo; a la derecha, mover y quitar */}
      <div className="flex items-center gap-1">
        <p className="min-w-0 flex-1 pl-0.5 text-[13px] font-medium">
          <span className="font-mono text-xs text-admin-gray-400">{String(index + 1).padStart(2, '0')}</span> · {kind}
        </p>
        {/* En la tienda van de izquierda a derecha: "antes" es más a la izquierda */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => onMove(-1)}
              disabled={isBusy || index === 0}
              aria-label={`Mover el medio ${index + 1} antes`}
              title="Mover antes (más a la izquierda)"
              className={tileButtonClass}
            >
              <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onMove(1)}
              disabled={isBusy || index === total - 1}
              aria-label={`Mover el medio ${index + 1} después`}
              title="Mover después (más a la derecha)"
              className={tileButtonClass}
            >
              <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </>
        )}
        <button
          type="button"
          onClick={onDelete}
          disabled={isBusy}
          aria-label={`Quitar el medio ${index + 1}`}
          title="Quitar"
          className={`${tileButtonClass} hover:bg-admin-danger-soft! hover:text-admin-danger!`}
        >
          <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      {/* Miniatura de la imagen principal completa, con su proporción real (sin recortes) */}
      <div className="relative overflow-hidden rounded-lg bg-admin-active">
        {item.mediaType === 'Video' ? (
          <video
            src={item.url}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="mx-auto block max-h-44 w-full object-contain"
          />
        ) : (
          <img
            src={cloudinaryUrl(item.url, 640)}
            alt={`Medio ${index + 1}`}
            loading="lazy"
            className="mx-auto block max-h-44 w-full object-contain"
          />
        )}
        {canHaveMobile && (
          <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
            <Monitor size={11} strokeWidth={2} aria-hidden="true" />
            Computador
          </span>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor={selectId} className="flex items-center gap-1 text-[11px] font-medium text-admin-gray-500">
          <Link2 size={12} strokeWidth={2} aria-hidden="true" />
          {isSavingLink ? 'Guardando enlace…' : 'Lleva a'}
        </label>
        <HomeCategorySelect
          id={selectId}
          value={item.categoryId}
          onChange={onLinkChange}
          tree={tree}
          emptyLabel="Sin enlace (solo imagen)"
          disabled={isBusy || isSavingLink}
          className="h-9 text-xs"
        />
        {linkInactive && (
          <p className="text-[11px] font-medium text-admin-warning-ink">La categoría está inactiva: en la tienda no será un enlace.</p>
        )}

        {/* Versión para celular (4:5 o 9:16): reemplaza a la principal en pantallas chicas */}
        {canHaveMobile && (
          <div className="pt-1.5">
            <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-admin-gray-500">
              <Smartphone size={12} strokeWidth={2} aria-hidden="true" />
              {mobileStatus ?? `Versión celular (${item.mobileUrl ? mobileAspectOf(item.mobileUrl) : '4:5 o 9:16'})`}
            </p>
            {mobilePercent !== null && (
              <AdminUploadProgress percent={mobilePercent} label="Progreso de la versión celular" className="mb-2" />
            )}
            <input
              id={mobileInputId}
              type="file"
              accept={BANNER_IMAGE_TYPES.join(',')}
              onChange={handleMobileInput}
              disabled={mobileBusy}
              className="sr-only"
            />
            {item.mobileUrl ? (
              <div className="flex items-center gap-2.5">
                <img
                  src={cloudinaryResizeAfter(item.mobileUrl, 160)}
                  alt="Versión para celular"
                  className={`${
                    mobileAspectOf(item.mobileUrl) === '9:16' ? 'aspect-[9/16]' : 'aspect-[4/5]'
                  } w-12 shrink-0 rounded-md bg-admin-active object-cover`}
                />
                <div className="flex flex-wrap gap-1.5">
                  <label
                    htmlFor={mobileInputId}
                    className={`${mobileButtonClass} ${mobileBusy ? 'pointer-events-none opacity-50' : ''}`}
                  >
                    Reemplazar
                  </label>
                  <button
                    type="button"
                    onClick={onMobileRemove}
                    disabled={mobileBusy}
                    className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-medium text-admin-danger transition-colors hover:bg-admin-danger-soft disabled:opacity-50"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            ) : (
              <label
                htmlFor={mobileInputId}
                className={`${mobileButtonClass} border-dashed ${mobileBusy ? 'pointer-events-none opacity-50' : ''}`}
              >
                <ImagePlus size={13} strokeWidth={1.75} aria-hidden="true" />
                Agregar versión celular (4:5 o 9:16)
              </label>
            )}
          </div>
        )}
      </div>
    </li>
  )
}

// ─── El editor ──────────────────────────────────────────────
interface HomeBannerEditorProps {
  sectionId: number
  items: HomeItemAdmin[]
  tree: AdminCategoryNode[]
}

function HomeBannerEditor({ sectionId, items, tree }: HomeBannerEditorProps) {
  const inputId = useId()
  const toast = useAdminToast()

  const upload = useUploadHomeItem(sectionId)
  const updateLink = useUpdateHomeItemLink(sectionId)
  const reorder = useReorderHomeItem(sectionId)
  const remove = useDeleteHomeItem(sectionId)
  const setMobile = useSetHomeItemMobile(sectionId)
  const removeMobile = useRemoveHomeItemMobile(sectionId)

  const [progress, setProgress] = useState<UploadProgress | null>(null)
  const [problems, setProblems] = useState<string[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [toDelete, setToDelete] = useState<HomeItemAdmin | null>(null)
  const [mobileToRemove, setMobileToRemove] = useState<HomeItemAdmin | null>(null)
  const [mobileProgress, setMobileProgress] = useState<{ itemId: number; percent: number } | null>(null)

  const remaining = MAX_BANNER_ITEMS - items.length
  const isUploading = progress !== null
  const isBusy = isUploading || reorder.isPending || remove.isPending

  // ─── Subir uno por uno (un video puede tardar) ────────────
  const uploadFiles = async (files: File[]) => {
    const found: string[] = []

    let valid = files.filter((file) => {
      const error = validateBannerFile(file)
      if (error) found.push(`${file.name}: ${error}`)
      return error === null
    })

    if (valid.length > remaining) {
      found.push(
        remaining === 0
          ? `El banner ya tiene ${MAX_BANNER_ITEMS} medios. Quita alguno para agregar otro.`
          : `Solo caben ${remaining} más: se subirán los primeros ${remaining}.`,
      )
      valid = valid.slice(0, remaining)
    }
    setProblems([...found])

    let uploaded = 0
    for (const [index, file] of valid.entries()) {
      setProgress({ current: index + 1, total: valid.length, fileName: file.name, percent: 0 })
      try {
        await upload.mutateAsync({
          file,
          categoryId: null, // El enlace se elige después en cada medio
          onProgress: (percent) => setProgress((prev) => (prev ? { ...prev, percent } : prev)),
        })
        uploaded++
      } catch (err) {
        found.push(`${file.name}: ${uploadErrorMessage(err)}`)
        setProblems([...found])
        if (err instanceof ApiRequestError && err.code === 'HOME_ITEM_LIMIT') break
      }
    }

    setProgress(null)
    if (uploaded > 0) toast({ message: uploaded === 1 ? 'Medio agregado al banner.' : `${uploaded} medios agregados.` })
  }

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = '' // Permite volver a elegir el mismo archivo
    if (files.length > 0) uploadFiles(files)
  }

  const handleDragOver = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault()
    if (!isBusy) setIsDragging(true)
  }

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault()
    setIsDragging(false)
    if (!isBusy) uploadFiles(Array.from(e.dataTransfer.files))
  }

  // ─── Enlace, orden y borrado ──────────────────────────────
  const changeLink = (item: HomeItemAdmin, categoryId: number | null) => {
    // El PUT reemplaza el enlace: null deja el medio sin enlace
    updateLink.mutate(
      { itemId: item.id, categoryId },
      {
        onSuccess: () => toast({ message: categoryId === null ? 'El medio ya no es un enlace.' : 'Enlace guardado.' }),
        onError: (err) => toast({ tone: 'error', message: err.message }),
      },
    )
  }

  const move = (index: number, direction: -1 | 1) => {
    const item = items[index]
    const target = items[index + direction]
    if (!item || !target) return
    reorder.mutate(
      { itemId: item.id, newDisplayOrder: target.displayOrder },
      { onError: (err) => toast({ tone: 'error', message: err.message }) },
    )
  }

  // ─── Versión para celular ─────────────────────────────────
  const uploadMobile = async (item: HomeItemAdmin, file: File) => {
    const problem = validateBannerMobileFile(file)
    if (problem) {
      toast({ tone: 'error', message: problem })
      return
    }
    const hadMobile = item.mobileUrl !== null
    setMobileProgress({ itemId: item.id, percent: 0 })
    // 4:5 o 9:16, el más cercano a la imagen: así se recorta y así se ve en la tienda
    const aspect = await detectMobileAspect(file)
    setMobile.mutate(
      {
        itemId: item.id,
        file,
        aspect,
        onProgress: (percent) => setMobileProgress({ itemId: item.id, percent }),
      },
      {
        onSuccess: () =>
          toast({
            message: hadMobile ? `Versión celular ${aspect} reemplazada.` : `Versión celular ${aspect} agregada.`,
          }),
        onError: (err) => toast({ tone: 'error', message: uploadErrorMessage(err) }),
        onSettled: () => setMobileProgress(null),
      },
    )
  }

  const confirmRemoveMobile = () => {
    if (!mobileToRemove) return
    removeMobile.mutate(mobileToRemove.id, {
      onSuccess: () => {
        setMobileToRemove(null)
        toast({ message: 'Versión celular quitada: en celular se usará la imagen principal.' })
      },
    })
  }

  const mobileStatusOf = (item: HomeItemAdmin) => {
    if (mobileProgress?.itemId === item.id) {
      return mobileProgress.percent < 100 ? `Subiendo versión celular… ${mobileProgress.percent}%` : 'Procesando…'
    }
    if (removeMobile.isPending && removeMobile.variables === item.id) return 'Quitando versión celular…'
    return null
  }

  const confirmDelete = () => {
    if (!toDelete) return
    remove.mutate(toDelete.id, {
      onSuccess: () => {
        setToDelete(null)
        toast({ message: 'Medio quitado del banner.' })
      },
    })
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {items.map((item, index) => (
          <BannerTile
            key={item.id}
            item={item}
            index={index}
            total={items.length}
            tree={tree}
            isBusy={isBusy}
            isSavingLink={updateLink.isPending && updateLink.variables?.itemId === item.id}
            onMove={(direction) => move(index, direction)}
            onLinkChange={(categoryId) => changeLink(item, categoryId)}
            onDelete={() => {
              remove.reset()
              setToDelete(item)
            }}
            canHaveMobile={items.length === 1}
            mobileStatus={mobileStatusOf(item)}
            mobilePercent={mobileProgress?.itemId === item.id ? mobileProgress.percent : null}
            onMobileFile={(file) => void uploadMobile(item, file)}
            onMobileRemove={() => {
              removeMobile.reset()
              setMobileToRemove(item)
            }}
          />
        ))}
      </ul>

      {items.length > 1 && items.some((item) => item.mobileUrl) && (
        <p className="flex items-start gap-1.5 rounded-[10px] bg-admin-bg px-3 py-2 text-[11px] text-admin-gray-600">
          <Smartphone size={13} strokeWidth={1.75} aria-hidden="true" className="mt-px shrink-0" />
          La versión celular solo se usa cuando el banner tiene una foto. Se conserva por si vuelves a dejar una sola.
        </p>
      )}

      {remaining > 0 && (
        <div>
          <label
            htmlFor={inputId}
            onDragOver={handleDragOver}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-dashed px-3 py-2 text-center text-[13px] font-medium transition-colors md:min-h-10 ${
              isDragging
                ? 'border-admin-accent bg-admin-accent/5 text-admin-accent'
                : 'border-admin-gray-300 bg-admin-surface text-admin-gray-700 hover:border-admin-accent hover:text-admin-accent'
            } ${isBusy ? 'pointer-events-none opacity-50' : ''}`}
          >
            <ImagePlus size={16} strokeWidth={1.6} aria-hidden="true" className={isUploading ? 'animate-pulse' : ''} />
            {isUploading ? 'Subiendo…' : `Subir imagen o video · quedan ${remaining}`}
          </label>
          <input
            id={inputId}
            type="file"
            accept={[...BANNER_IMAGE_TYPES, ...BANNER_VIDEO_TYPES].join(',')}
            multiple={remaining > 1}
            onChange={handleInputChange}
            disabled={isBusy}
            className="sr-only"
          />

        </div>
      )}

      <p className="text-[11px] leading-relaxed text-admin-gray-500">
        De 1 a {MAX_BANNER_ITEMS}, uno al lado del otro y en este orden; uno solo ocupa todo el ancho. Imágenes JPG,
        PNG, WebP o GIF hasta {MAX_BANNER_IMAGE_MB} MB. Videos MP4, WebM o MOV hasta {MAX_BANNER_VIDEO_MB} MB (sin
        sonido y en bucle). Si la imagen lleva texto, debe ir dentro de la imagen. También puedes arrastrar los
        archivos.
      </p>

      {progress && (
        <div role="status" className="space-y-1.5">
          <p className="text-xs text-admin-gray-600">
            Subiendo {progress.total > 1 ? `${progress.current} de ${progress.total}: ` : ''}
            {progress.fileName} ({progress.percent}%)
            {progress.percent === 100 && ' · procesando…'}
          </p>
          <AdminUploadProgress percent={progress.percent} />
        </div>
      )}

      {problems.length > 0 && (
        <ul role="alert" className="space-y-1 rounded-[10px] border border-admin-danger-line bg-admin-danger-soft px-3 py-2 text-xs text-admin-danger">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}

      <AdminConfirmDialog
        isOpen={mobileToRemove !== null}
        title="¿Quitar la versión celular?"
        message="Se borrará de forma permanente. En celular se mostrará la imagen principal recortada."
        confirmLabel="Quitar"
        loadingLabel="Quitando..."
        isLoading={removeMobile.isPending}
        error={removeMobile.error?.message ?? null}
        onConfirm={confirmRemoveMobile}
        onCancel={() => setMobileToRemove(null)}
      />

      <AdminConfirmDialog
        isOpen={toDelete !== null}
        title={toDelete?.mediaType === 'Video' ? '¿Quitar el video?' : '¿Quitar esta imagen?'}
        message="Se borrará de forma permanente, también de Cloudinary, y los siguientes se correrán un puesto."
        confirmLabel="Quitar"
        loadingLabel="Quitando..."
        isLoading={remove.isPending}
        error={remove.error?.message ?? null}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

export default HomeBannerEditor
