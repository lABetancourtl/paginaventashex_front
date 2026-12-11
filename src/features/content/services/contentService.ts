import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '../../../api/client'
import type {
  ContentPage,
  ContentPageLink,
  SaveContentPageRequest,
  StoreSettings,
  UpdateStoreSettingsRequest,
} from '../types'

// ─── Tienda ──────────────────────────────────────────────────
export function getStoreSettings(): Promise<StoreSettings> {
  return apiGet<StoreSettings>('/content/settings')
}

export function getContentLinks(): Promise<ContentPageLink[]> {
  return apiGet<ContentPageLink[]>('/content/pages')
}

export function getContentPage(slug: string): Promise<ContentPage> {
  return apiGet<ContentPage>(`/content/pages/${encodeURIComponent(slug)}`)
}

// ─── Admin ───────────────────────────────────────────────────
const adminUrl = '/admin/content'

export function updateStoreSettings(request: UpdateStoreSettingsRequest): Promise<StoreSettings> {
  return apiPut<StoreSettings>(`${adminUrl}/settings`, request)
}

export function getAdminContentPages(): Promise<ContentPage[]> {
  return apiGet<ContentPage[]>(`${adminUrl}/pages`)
}

// Retorna el id de la página creada (queda al final de su grupo)
export function createContentPage(request: SaveContentPageRequest): Promise<number> {
  return apiPost<number>(`${adminUrl}/pages`, request)
}

export async function updateContentPage(id: number, request: SaveContentPageRequest): Promise<void> {
  await apiPut<unknown>(`${adminUrl}/pages/${id}`, request)
}

export async function moveContentPage(id: number, direction: 'up' | 'down'): Promise<void> {
  await apiPatch<unknown>(`${adminUrl}/pages/${id}/move`, { direction })
}

export async function deleteContentPage(id: number): Promise<void> {
  await apiDelete<unknown>(`${adminUrl}/pages/${id}`)
}
