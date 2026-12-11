import { useState } from 'react'
import type { FormEvent } from 'react'
import { ExternalLink, Lock, Trash2 } from 'lucide-react'
import AdminCard from '../AdminCard'
import AdminField, { AdminInputGroup } from '../AdminField'
import AdminSwitch from '../AdminSwitch'
import AdminConfirmDialog from '../AdminConfirmDialog'
import MarkdownEditor from './MarkdownEditor'
import { adminInputClass, adminPrimaryButtonClass, adminSecondaryButtonClass } from '../../adminStyles'
import { useAdminToast } from '../../toast/toastContext'
import {
  useCreateContentPage,
  useDeleteContentPage,
  useUpdateContentPage,
} from '../../../features/content/hooks/useContent'
import { CONTENT_GROUP_LABELS, FOOTER_GROUPS, contentPagePath } from '../../../features/content/types'
import type { ContentGroup, ContentPage, SaveContentPageRequest } from '../../../features/content/types'
import { slugify } from '../../../utils/slug'

interface ContentPageEditorProps {
  page: ContentPage | null // null = página nueva
  onSaved: (id: number) => void
  onDeleted: () => void
}

// Edición de un texto: título, dirección, grupo, publicado y contenido en Markdown.
// Los textos de sistema (pestañas del producto) solo cambian título y contenido
function ContentPageEditor({ page, onSaved, onDeleted }: ContentPageEditorProps) {
  const toast = useAdminToast()
  const create = useCreateContentPage()
  const update = useUpdateContentPage()
  const remove = useDeleteContentPage()
  const isNew = page === null
  const isSystem = page?.isSystem ?? false

  const [form, setForm] = useState<SaveContentPageRequest>(() => ({
    title: page?.title ?? '',
    slug: page?.slug ?? '',
    body: page?.body ?? '',
    group: page?.group ?? 'About',
    isPublished: page?.isPublished ?? true,
  }))
  // En una página nueva, la dirección sigue al título hasta que el admin la edite a mano
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const errors = {
    title: !form.title.trim() ? 'Escribe un título.' : undefined,
    slug: !form.slug ? 'La dirección es obligatoria.' : undefined,
  }
  const saving = create.isPending || update.isPending
  const serverError = create.error?.message ?? update.error?.message

  const setTitle = (title: string) =>
    setForm((prev) => ({ ...prev, title, slug: slugTouched ? prev.slug : slugify(title) }))

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (errors.title || errors.slug) return
    const request = { ...form, title: form.title.trim() }
    if (isNew) {
      create.mutate(request, {
        onSuccess: (id) => {
          toast({ tone: 'success', message: `Página "${request.title}" creada.` })
          onSaved(id)
        },
      })
    } else {
      update.mutate(
        { id: page.id, request },
        {
          onSuccess: () => {
            toast({ tone: 'success', message: 'Cambios guardados. La tienda ya los muestra.' })
            onSaved(page.id)
          },
        },
      )
    }
  }

  const handleDelete = () => {
    if (!page) return
    remove.mutate(page.id, {
      onSuccess: () => {
        setConfirmDelete(false)
        toast({ tone: 'success', message: `Página "${page.title}" eliminada.` })
        onDeleted()
      },
    })
  }

  return (
    <AdminCard
      title={isNew ? 'Nueva página' : page.title}
      description={
        isSystem
          ? 'Texto del detalle de producto: puedes cambiar el título y el contenido.'
          : 'Se enlaza desde el footer de la tienda.'
      }
      actions={
        !isNew &&
        form.isPublished &&
        !isSystem && (
          <a
            href={contentPagePath(page.slug)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${adminSecondaryButtonClass} h-8 px-2.5 text-xs`}
          >
            <ExternalLink size={14} aria-hidden="true" /> Ver en la tienda
          </a>
        )
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <AdminField id="page-title" label="Título" required error={submitted ? errors.title : undefined}>
            <input
              id="page-title"
              value={form.title}
              maxLength={120}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={submitted && errors.title ? true : undefined}
              className={adminInputClass}
            />
          </AdminField>

          <AdminField
            id="page-slug"
            label="Dirección"
            required
            error={submitted ? errors.slug : undefined}
            hint={isSystem ? (
              <span className="inline-flex items-center gap-1">
                <Lock size={12} aria-hidden="true" /> La usa la tienda: no se puede cambiar.
              </span>
            ) : 'Solo minúsculas sin tilde, números y guiones.'}
          >
            <AdminInputGroup prefix="/info/">
              <input
                id="page-slug"
                value={form.slug}
                disabled={isSystem}
                maxLength={80}
                onChange={(e) => {
                  setSlugTouched(true)
                  setForm((prev) => ({ ...prev, slug: slugify(e.target.value.replace(/\s/g, '-')) || '' }))
                }}
                aria-invalid={submitted && errors.slug ? true : undefined}
                className={`${adminInputClass} pl-14`}
              />
            </AdminInputGroup>
          </AdminField>
        </div>

        {!isSystem && (
          <div className="grid gap-4 md:grid-cols-2">
            <AdminField id="page-group" label="Sección del footer">
              <select
                id="page-group"
                value={form.group}
                onChange={(e) => setForm((prev) => ({ ...prev, group: e.target.value as ContentGroup }))}
                className={adminInputClass}
              >
                {FOOTER_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {CONTENT_GROUP_LABELS[group]}
                  </option>
                ))}
              </select>
            </AdminField>
            <div className="flex items-end pb-2.5">
              <label className="flex items-center gap-3 text-sm text-admin-text">
                <AdminSwitch
                  checked={form.isPublished}
                  label="Publicada"
                  onChange={() => setForm((prev) => ({ ...prev, isPublished: !prev.isPublished }))}
                />
                {form.isPublished ? 'Publicada: se ve en la tienda' : 'Oculta: no se ve en la tienda'}
              </label>
            </div>
          </div>
        )}

        <AdminField id="page-body" label="Contenido" hint="Usa la barra para títulos, negritas, listas, notas y enlaces.">
          <MarkdownEditor
            id="page-body"
            value={form.body}
            onChange={(body) => setForm((prev) => ({ ...prev, body }))}
            describedBy="page-body-hint"
          />
        </AdminField>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-admin-line pt-4">
          {!isNew && !isSystem ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-admin-danger hover:underline"
            >
              <Trash2 size={15} aria-hidden="true" /> Eliminar página
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-3">
            {serverError && (
              <p role="alert" className="text-sm font-medium text-admin-danger">
                {serverError}
              </p>
            )}
            <button type="submit" disabled={saving} className={adminPrimaryButtonClass}>
              {saving ? 'Guardando...' : isNew ? 'Crear página' : 'Guardar cambios'}
            </button>
          </div>
        </div>
      </form>

      <AdminConfirmDialog
        isOpen={confirmDelete}
        title="Eliminar página"
        message={`"${page?.title ?? ''}" dejará de verse en la tienda y su enlace desaparecerá del footer. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        loadingLabel="Eliminando..."
        isLoading={remove.isPending}
        error={remove.error?.message ?? null}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </AdminCard>
  )
}

export default ContentPageEditor
