import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createContentPage,
  deleteContentPage,
  getAdminContentPages,
  getContentLinks,
  getContentPage,
  getStoreSettings,
  moveContentPage,
  updateContentPage,
  updateStoreSettings,
} from '../services/contentService'
import { contentKeys } from '../queryKeys'
import type { SaveContentPageRequest } from '../types'

// El contenido cambia muy poco: se pide una vez y se reutiliza mientras se navega
const CONTENT_STALE_MS = 10 * 60 * 1000

// ─── Tienda ──────────────────────────────────────────────────
export function useStoreSettings() {
  return useQuery({ queryKey: contentKeys.settings, queryFn: getStoreSettings, staleTime: CONTENT_STALE_MS })
}

export function useContentLinks() {
  return useQuery({ queryKey: contentKeys.links, queryFn: getContentLinks, staleTime: CONTENT_STALE_MS })
}

export function useContentPage(slug: string) {
  return useQuery({
    queryKey: contentKeys.page(slug),
    queryFn: () => getContentPage(slug),
    staleTime: CONTENT_STALE_MS,
    enabled: slug !== '',
  })
}

// ─── Admin ───────────────────────────────────────────────────
// Cualquier cambio del admin invalida también lo que ve la tienda (contentKeys.all)
function useInvalidateContent() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: contentKeys.all })
}

export function useAdminContentPages() {
  return useQuery({ queryKey: contentKeys.admin, queryFn: getAdminContentPages })
}

export function useUpdateStoreSettings() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateContent()
  return useMutation({
    mutationFn: updateStoreSettings,
    onSuccess: (saved) => {
      queryClient.setQueryData(contentKeys.settings, saved)
      void invalidate()
    },
  })
}

export function useCreateContentPage() {
  const invalidate = useInvalidateContent()
  return useMutation({ mutationFn: createContentPage, onSuccess: invalidate })
}

export function useUpdateContentPage() {
  const invalidate = useInvalidateContent()
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: SaveContentPageRequest }) => updateContentPage(id, request),
    onSuccess: invalidate,
  })
}

export function useMoveContentPage() {
  const invalidate = useInvalidateContent()
  return useMutation({
    mutationFn: ({ id, direction }: { id: number; direction: 'up' | 'down' }) => moveContentPage(id, direction),
    onSettled: invalidate,
  })
}

export function useDeleteContentPage() {
  const invalidate = useInvalidateContent()
  return useMutation({ mutationFn: deleteContentPage, onSuccess: invalidate })
}
